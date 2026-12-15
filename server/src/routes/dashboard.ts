import { and, desc, eq, gte, isNull, lt, sql } from "drizzle-orm";
import { Router } from "express";

import { db } from "../db";
import { categories, events, expenses } from "../db/schema";
import { currentUser } from "../lib/auth";
import { parse, route } from "../lib/http";
import { expenseSelection, getEventAggregates } from "../lib/queries";
import {
  serializeEvent,
  serializeExpense,
  toMoney,
  type CategoryBreakdownDTO,
  type DashboardSummaryDTO,
} from "../lib/serialize";
import { monthQuerySchema } from "../lib/validation";

export const dashboardRouter = Router();

function monthBounds(month: string) {
  const [year, number] = month.split("-").map(Number);
  const start = new Date(Date.UTC(year!, number! - 1, 1));
  const end = new Date(Date.UTC(year!, number!, 1));
  return { start, end };
}

dashboardRouter.get(
  "/summary",
  route(async (req, res) => {
    const userId = currentUser(req).id;
    const query = parse(monthQuerySchema, req.query);
    const now = new Date();
    const month =
      query.month ??
      `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, "0")}`;
    const { start, end } = monthBounds(month);
    const todayStart = new Date(now);
    todayStart.setUTCHours(0, 0, 0, 0);

    const dailyInMonth = and(
      eq(expenses.userId, userId),
      isNull(expenses.eventId),
      gte(expenses.spentAt, start),
      lt(expenses.spentAt, end),
    );

    const [monthlyResult, todayResult, breakdown, recentRows, activeEvents] =
      await Promise.all([
        db
          .select({
            total: sql<string>`coalesce(sum(${expenses.amount}), 0)`.as("total"),
          })
          .from(expenses)
          .where(dailyInMonth),
        db
          .select({
            total: sql<string>`coalesce(sum(${expenses.amount}), 0)`.as("total"),
          })
          .from(expenses)
          .where(
            and(
              eq(expenses.userId, userId),
              isNull(expenses.eventId),
              gte(expenses.spentAt, todayStart),
            ),
          ),
        db
          .select({
            categoryId: categories.id,
            name: categories.name,
            color: categories.color,
            icon: categories.icon,
            amount: sql<string>`sum(${expenses.amount})`.as("amount"),
          })
          .from(expenses)
          .innerJoin(categories, eq(expenses.categoryId, categories.id))
          .where(dailyInMonth)
          .groupBy(
            categories.id,
            categories.name,
            categories.color,
            categories.icon,
          )
          .orderBy(desc(sql`sum(${expenses.amount})`)),
        db
          .select(expenseSelection)
          .from(expenses)
          .innerJoin(categories, eq(expenses.categoryId, categories.id))
          .leftJoin(events, eq(expenses.eventId, events.id))
          .where(eq(expenses.userId, userId))
          .orderBy(desc(expenses.spentAt))
          .limit(8),
        getEventAggregates(userId, "active"),
      ]);

    const monthlyDailySpend = toMoney(monthlyResult[0]?.total ?? 0);
    const todaySpend = toMoney(todayResult[0]?.total ?? 0);
    const breakdownTotal = breakdown.reduce(
      (acc, row) => acc + toMoney(row.amount),
      0,
    );

    const categoryBreakdown: CategoryBreakdownDTO[] = breakdown.map((row) => {
      const amount = toMoney(row.amount);
      return {
        categoryId: row.categoryId,
        name: row.name,
        color: row.color,
        icon: row.icon,
        amount,
        percentage:
          breakdownTotal > 0
            ? Math.round((amount / breakdownTotal) * 1000) / 10
            : 0,
      };
    });

    const serializedEvents = activeEvents.map(serializeEvent);

    const summary: DashboardSummaryDTO = {
      month,
      monthlyDailySpend,
      todaySpend,
      activeEventsRemaining: serializedEvents.reduce(
        (acc, event) => acc + event.remainingBudget,
        0,
      ),
      categoryBreakdown,
      recentTransactions: recentRows.map(serializeExpense),
      activeEvents: serializedEvents,
    };

    res.json(summary);
  }),
);
