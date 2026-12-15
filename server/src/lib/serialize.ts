import type { Category, Event, Expense } from "../db/schema";

/** Postgres DECIMAL values arrive as strings; API consumers get numbers. */
export const toMoney = (value: string | number): number =>
  Math.round(Number(value) * 100) / 100;

const toISO = (value: Date | string | null | undefined): string | null =>
  value == null ? null : new Date(value).toISOString();

export interface CategoryDTO {
  id: number;
  name: string;
  type: "daily" | "event" | "both";
  color: string;
  icon: string;
}

export interface EventDTO {
  id: number;
  name: string;
  description: string | null;
  totalBudget: number;
  startDate: string;
  endDate: string | null;
  status: "active" | "completed";
  createdAt: string;
  spentAmount: number;
  remainingBudget: number;
  percentage: number;
  expenseCount: number;
}

export interface ExpenseDTO {
  id: number;
  title: string;
  amount: number;
  categoryId: number;
  categoryName: string;
  categoryColor: string;
  categoryIcon: string;
  eventId: number | null;
  eventName: string | null;
  paymentMethod: "UPI" | "Cash" | "Card" | "NetBanking";
  note: string | null;
  spentAt: string;
  createdAt: string;
}

export interface CategoryBreakdownDTO {
  categoryId: number;
  name: string;
  color: string;
  icon: string;
  amount: number;
  percentage: number;
}

export interface DashboardSummaryDTO {
  month: string;
  monthlyDailySpend: number;
  todaySpend: number;
  activeEventsRemaining: number;
  categoryBreakdown: CategoryBreakdownDTO[];
  recentTransactions: ExpenseDTO[];
  activeEvents: EventDTO[];
}

export interface ExpenseJoined {
  expense: Expense;
  category: { id: number; name: string; color: string; icon: string };
  event: { id: number; name: string } | null;
}

export const serializeCategory = (row: Category): CategoryDTO => ({
  id: row.id,
  name: row.name,
  type: row.type,
  color: row.color,
  icon: row.icon,
});

export const serializeExpense = (row: ExpenseJoined): ExpenseDTO => ({
  id: row.expense.id,
  title: row.expense.title,
  amount: toMoney(row.expense.amount),
  categoryId: row.category.id,
  categoryName: row.category.name,
  categoryColor: row.category.color,
  categoryIcon: row.category.icon,
  eventId: row.expense.eventId,
  eventName: row.event?.name ?? null,
  paymentMethod: row.expense.paymentMethod,
  note: row.expense.note,
  spentAt: toISO(row.expense.spentAt)!,
  createdAt: toISO(row.expense.createdAt)!,
});

export interface EventAggregateRow {
  id: number;
  name: string;
  description: string | null;
  totalBudget: string;
  startDate: Date;
  endDate: Date | null;
  status: "active" | "completed";
  createdAt: Date;
  spentAmount: string | number | null;
  expenseCount: number | null;
}

export const serializeEvent = (row: EventAggregateRow): EventDTO => {
  const totalBudget = toMoney(row.totalBudget);
  const spentAmount = toMoney(row.spentAmount ?? 0);
  const remainingBudget = toMoney(Math.max(totalBudget - spentAmount, 0));

  return {
    id: row.id,
    name: row.name,
    description: row.description,
    totalBudget,
    startDate: toISO(row.startDate)!,
    endDate: toISO(row.endDate),
    status: row.status,
    createdAt: toISO(row.createdAt)!,
    spentAmount,
    remainingBudget,
    percentage:
      totalBudget > 0
        ? Math.round((spentAmount / totalBudget) * 1000) / 10
        : 0,
    expenseCount: Number(row.expenseCount ?? 0),
  };
};

export const toEventAggregateRow = (event: Event): EventAggregateRow => ({
  id: event.id,
  name: event.name,
  description: event.description,
  totalBudget: event.totalBudget,
  startDate: event.startDate,
  endDate: event.endDate,
  status: event.status,
  createdAt: event.createdAt,
  spentAmount: 0,
  expenseCount: 0,
});

