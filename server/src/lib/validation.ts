import { createInsertSchema, createUpdateSchema } from "drizzle-zod";
import { z } from "zod";

import { categories, events, expenses } from "../db/schema";

/** Express 5 query values can be arrays — normalise to the first value. */
const first = (value: unknown): unknown =>
  Array.isArray(value) ? value[0] : value;

const optionalQueryString = z.preprocess(
  (value) => {
    const normalised = first(value);
    return normalised === "" || normalised == null ? undefined : normalised;
  },
  z.string().trim().optional(),
);

const optionalQueryId = z.preprocess(
  (value) => {
    const normalised = first(value);
    return normalised === "" || normalised == null ? undefined : normalised;
  },
  z.coerce.number().int().positive().optional(),
);

export const idParamSchema = z.object({
  id: z.coerce.number().int().positive("Invalid id"),
});

export const monthQuerySchema = z.object({
  month: z
    .string()
    .regex(/^\d{4}-\d{2}$/, "month must be formatted as YYYY-MM")
    .optional(),
});

export const expenseQuerySchema = z.object({
  type: z.enum(["all", "daily", "event"]).optional().default("all"),
  eventId: optionalQueryId,
  categoryId: optionalQueryId,
  startDate: optionalQueryString,
  endDate: optionalQueryString,
  q: optionalQueryString,
});

const expenseInsertBase = createInsertSchema(expenses, {
  title: (schema) => schema.trim().min(1, "Title is required").max(200),
});

export const createExpenseSchema = expenseInsertBase
  .omit({ id: true, createdAt: true, userId: true })
  .extend({
    amount: z.coerce
      .number("Amount must be a number")
      .positive("Amount must be greater than 0")
      .max(99_999_999_999.99, "Amount is too large"),
    eventId: z.number().int().positive().nullable().optional().default(null),
    note: z.string().trim().max(2000).nullable().optional().default(null),
    spentAt: z.coerce.date().optional(),
  });

export const createCategorySchema = createInsertSchema(categories, {
  name: (schema) => schema.trim().min(1, "Name is required").max(80),
})
  .omit({ id: true, userId: true })
  .extend({
    color: z
      .string()
      .regex(/^#[0-9a-fA-F]{6}$/, "color must be a hex value such as #f97316"),
    type: z.enum(["daily", "event", "both"]).optional().default("both"),
    icon: z.string().trim().min(1).max(50).optional().default("tag"),
  });

const eventInsertBase = createInsertSchema(events, {
  name: (schema) => schema.trim().min(1, "Name is required").max(150),
});

export const createEventSchema = eventInsertBase
  .omit({ id: true, createdAt: true, userId: true })
  .extend({
    totalBudget: z.coerce
      .number("Budget must be a number")
      .positive("Budget must be greater than 0")
      .max(99_999_999_999.99, "Budget is too large"),
    description: z.string().trim().max(2000).nullable().optional().default(null),
    startDate: z.coerce.date(),
    endDate: z.coerce.date().nullable().optional().default(null),
    status: z.enum(["active", "completed"]).optional().default("active"),
  })
  .refine(
    (data) => !data.endDate || data.endDate >= data.startDate,
    { message: "endDate cannot be before startDate", path: ["endDate"] },
  );

const eventUpdateBase = createUpdateSchema(events, {
  name: (schema) => schema.trim().min(1, "Name is required").max(150),
});

export const updateEventSchema = eventUpdateBase
  .omit({ id: true, createdAt: true, userId: true })
  .extend({
    totalBudget: z.coerce.number().positive().max(99_999_999_999.99).optional(),
    description: z.string().trim().max(2000).nullable().optional(),
    startDate: z.coerce.date().optional(),
    endDate: z.coerce.date().nullable().optional(),
    status: z.enum(["active", "completed"]).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided",
  })
  .refine(
    (data) => {
      const start = data.startDate;
      const end = data.endDate;
      return !start || !end || end >= start;
    },
    { message: "endDate cannot be before startDate", path: ["endDate"] },
  );

export const registerSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(80),
  email: z.string().trim().toLowerCase().email("Enter a valid email"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128, "Password is too long"),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email"),
  password: z.string().min(1, "Password is required"),
});

export type CreateExpenseInput = z.infer<typeof createExpenseSchema>;
export type CreateCategoryInput = z.infer<typeof createCategorySchema>;
export type CreateEventInput = z.infer<typeof createEventSchema>;
export type UpdateEventInput = z.infer<typeof updateEventSchema>;
export type ExpenseQuery = z.infer<typeof expenseQuerySchema>;
