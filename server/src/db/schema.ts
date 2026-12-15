import { relations } from "drizzle-orm";
import {
  decimal,
  index,
  integer,
  pgEnum,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
  varchar,
} from "drizzle-orm/pg-core";

/** Every account owns its own categories, events and expenses. */
export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 80 }).notNull(),
  email: varchar("email", { length: 160 }).notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

/** Categories can be used for daily spending, event spending, or both. */
export const categoryTypeEnum = pgEnum("category_type", [
  "daily",
  "event",
  "both",
]);

/** Lifecycle of an event budget. */
export const eventStatusEnum = pgEnum("event_status", [
  "active",
  "completed",
]);

/** Supported payment rails (all common in India). */
export const paymentMethodEnum = pgEnum("payment_method", [
  "UPI",
  "Cash",
  "Card",
  "NetBanking",
]);

export const categories = pgTable(
  "categories",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    name: varchar("name", { length: 80 }).notNull(),
    type: categoryTypeEnum("type").notNull().default("both"),
    /** Hex colour, e.g. "#f97316" — reused by Recharts for a consistent palette. */
    color: varchar("color", { length: 7 }).notNull(),
    /** Name of a Lucide icon, resolved on the client. */
    icon: varchar("icon", { length: 50 }).notNull().default("tag"),
  },
  (table) => [
    uniqueIndex("categories_user_name_idx").on(table.userId, table.name),
    index("categories_user_id_idx").on(table.userId),
  ],
);

export const events = pgTable(
  "events",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    name: varchar("name", { length: 150 }).notNull(),
    description: text("description"),
    /** Money is always DECIMAL(12, 2) — never FLOAT. */
    totalBudget: decimal("total_budget", { precision: 12, scale: 2 }).notNull(),
    startDate: timestamp("start_date", { withTimezone: true }).notNull(),
    endDate: timestamp("end_date", { withTimezone: true }),
    status: eventStatusEnum("status").notNull().default("active"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("events_status_idx").on(table.status),
    index("events_user_id_idx").on(table.userId),
  ],
);

export const expenses = pgTable(
  "expenses",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    title: varchar("title", { length: 200 }).notNull(),
    /** Money is always DECIMAL(12, 2) — never FLOAT. */
    amount: decimal("amount", { precision: 12, scale: 2 }).notNull(),
    categoryId: integer("category_id")
      .notNull()
      .references(() => categories.id, { onDelete: "restrict" }),
    /** NULL means a daily expense; a value links the expense to an event. */
    eventId: integer("event_id").references(() => events.id, {
      onDelete: "cascade",
    }),
    paymentMethod: paymentMethodEnum("payment_method").notNull(),
    note: text("note"),
    spentAt: timestamp("spent_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("expenses_event_id_idx").on(table.eventId),
    index("expenses_category_id_idx").on(table.categoryId),
    index("expenses_spent_at_idx").on(table.spentAt),
    index("expenses_user_id_idx").on(table.userId),
  ],
);

export const usersRelations = relations(users, ({ many }) => ({
  categories: many(categories),
  events: many(events),
  expenses: many(expenses),
}));

export const categoriesRelations = relations(categories, ({ one, many }) => ({
  user: one(users, { fields: [categories.userId], references: [users.id] }),
  expenses: many(expenses),
}));

export const eventsRelations = relations(events, ({ one, many }) => ({
  user: one(users, { fields: [events.userId], references: [users.id] }),
  expenses: many(expenses),
}));

export const expensesRelations = relations(expenses, ({ one }) => ({
  user: one(users, { fields: [expenses.userId], references: [users.id] }),
  category: one(categories, {
    fields: [expenses.categoryId],
    references: [categories.id],
  }),
  event: one(events, {
    fields: [expenses.eventId],
    references: [events.id],
  }),
}));

export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
export type Category = typeof categories.$inferSelect;
export type NewCategory = typeof categories.$inferInsert;
export type Event = typeof events.$inferSelect;
export type NewEvent = typeof events.$inferInsert;
export type Expense = typeof expenses.$inferSelect;
export type NewExpense = typeof expenses.$inferInsert;
