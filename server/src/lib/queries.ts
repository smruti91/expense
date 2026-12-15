import { and, desc, eq, sql } from "drizzle-orm";

import { db } from "../db";
import { categories, events, expenses } from "../db/schema";
import type { EventAggregateRow, ExpenseJoined } from "./serialize";

/** Shared selection for an event plus its computed spend. */
export const eventAggregateSelection = {
  id: events.id,
  name: events.name,
  description: events.description,
  totalBudget: events.totalBudget,
  startDate: events.startDate,
  endDate: events.endDate,
  status: events.status,
  createdAt: events.createdAt,
  spentAmount: sql<string>`coalesce(sum(${expenses.amount}), 0)`.as(
    "spent_amount",
  ),
  expenseCount: sql<number>`count(${expenses.id})::int`.as("expense_count"),
};

export async function getEventAggregates(
  userId: number,
  status?: "active" | "completed",
): Promise<EventAggregateRow[]> {
  const conditions = [eq(events.userId, userId)];
  if (status) conditions.push(eq(events.status, status));

  return db
    .select(eventAggregateSelection)
    .from(events)
    .leftJoin(expenses, eq(expenses.eventId, events.id))
    .where(and(...conditions))
    .groupBy(events.id)
    .orderBy(desc(events.startDate));
}

export async function getEventAggregate(
  userId: number,
  id: number,
): Promise<EventAggregateRow | undefined> {
  const rows = await db
    .select(eventAggregateSelection)
    .from(events)
    .leftJoin(expenses, eq(expenses.eventId, events.id))
    .where(and(eq(events.userId, userId), eq(events.id, id)))
    .groupBy(events.id);

  return rows[0];
}

/** Shared selection returning an expense with its category and event names. */
export const expenseSelection = {
  expense: expenses,
  category: {
    id: categories.id,
    name: categories.name,
    color: categories.color,
    icon: categories.icon,
  },
  event: {
    id: events.id,
    name: events.name,
  },
};

export type ExpenseSelectionRow = ExpenseJoined;
