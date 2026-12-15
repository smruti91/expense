import { and, desc, eq, gte, ilike, isNotNull, isNull, lt, or } from "drizzle-orm";
import { Router } from "express";

import { db } from "../db";
import { categories, events, expenses, type NewExpense } from "../db/schema";
import { currentUser } from "../lib/auth";
import { parse, route, ApiError } from "../lib/http";
import { expenseSelection } from "../lib/queries";
import { serializeExpense } from "../lib/serialize";
import {
  createExpenseSchema,
  expenseQuerySchema,
  idParamSchema,
} from "../lib/validation";

export const expensesRouter = Router();

function parseDateFilter(value: string | undefined, endOfDay = false) {
  if (!value) return undefined;
  const dateOnly = /^\d{4}-\d{2}-\d{2}$/.test(value);
  const date = new Date(endOfDay && dateOnly ? `${value}T23:59:59.999Z` : value);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

expensesRouter.get(
  "/",
  route(async (req, res) => {
    const userId = currentUser(req).id;
    const query = parse(expenseQuerySchema, req.query);

    const conditions = [eq(expenses.userId, userId)];
    if (query.type === "daily") conditions.push(isNull(expenses.eventId));
    if (query.type === "event") conditions.push(isNotNull(expenses.eventId));
    if (query.eventId) conditions.push(eq(expenses.eventId, query.eventId));
    if (query.categoryId)
      conditions.push(eq(expenses.categoryId, query.categoryId));

    const start = parseDateFilter(query.startDate);
    const end = parseDateFilter(query.endDate, true);
    if (start) conditions.push(gte(expenses.spentAt, start));
    if (end) conditions.push(lt(expenses.spentAt, end));

    if (query.q) {
      const pattern = `%${query.q}%`;
      conditions.push(
        or(ilike(expenses.title, pattern), ilike(expenses.note, pattern))!,
      );
    }

    const rows = await db
      .select(expenseSelection)
      .from(expenses)
      .innerJoin(categories, eq(expenses.categoryId, categories.id))
      .leftJoin(events, eq(expenses.eventId, events.id))
      .where(and(...conditions))
      .orderBy(desc(expenses.spentAt))
      .limit(500);

    res.json(rows.map(serializeExpense));
  }),
);

expensesRouter.post(
  "/",
  route(async (req, res) => {
    const userId = currentUser(req).id;
    const input = parse(createExpenseSchema, req.body);

    const category = await db
      .select({ id: categories.id })
      .from(categories)
      .where(and(eq(categories.id, input.categoryId), eq(categories.userId, userId)))
      .limit(1);
    if (!category.length) {
      throw new ApiError(400, "categoryId does not reference a valid category", {
        field: "categoryId",
      });
    }

    if (input.eventId != null) {
      const event = await db
        .select({ id: events.id })
        .from(events)
        .where(and(eq(events.id, input.eventId), eq(events.userId, userId)))
        .limit(1);
      if (!event.length) {
        throw new ApiError(400, "eventId does not reference a valid event", {
          field: "eventId",
        });
      }
    }

    const values: NewExpense = {
      userId,
      title: input.title,
      amount: input.amount.toFixed(2),
      categoryId: input.categoryId,
      eventId: input.eventId ?? null,
      paymentMethod: input.paymentMethod,
      note: input.note ?? null,
      spentAt: input.spentAt ?? new Date(),
      createdAt: new Date(),
    };

    const [created] = await db.insert(expenses).values(values).returning();

    const [row] = await db
      .select(expenseSelection)
      .from(expenses)
      .innerJoin(categories, eq(expenses.categoryId, categories.id))
      .leftJoin(events, eq(expenses.eventId, events.id))
      .where(and(eq(expenses.id, created!.id), eq(expenses.userId, userId)));

    res.status(201).json(serializeExpense(row!));
  }),
);

expensesRouter.delete(
  "/:id",
  route(async (req, res) => {
    const userId = currentUser(req).id;
    const { id } = parse(idParamSchema, req.params);

    const deleted = await db
      .delete(expenses)
      .where(and(eq(expenses.id, id), eq(expenses.userId, userId)))
      .returning({ id: expenses.id });

    if (!deleted.length) {
      throw new ApiError(404, "Expense not found");
    }

    res.json({ success: true, id });
  }),
);
