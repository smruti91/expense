export interface AuthUser {
  id: number;
  name: string;
  email: string;
}

export type CategoryType = "daily" | "event" | "both";
export type EventStatus = "active" | "completed";
export type PaymentMethod = "UPI" | "Cash" | "Card" | "NetBanking";

export interface Category {
  id: number;
  name: string;
  type: CategoryType;
  color: string;
  icon: string;
}

export interface EventWithStats {
  id: number;
  name: string;
  description: string | null;
  totalBudget: number;
  startDate: string;
  endDate: string | null;
  status: EventStatus;
  createdAt: string;
  spentAmount: number;
  remainingBudget: number;
  percentage: number;
  expenseCount: number;
}

export interface Expense {
  id: number;
  title: string;
  amount: number;
  categoryId: number;
  categoryName: string;
  categoryColor: string;
  categoryIcon: string;
  eventId: number | null;
  eventName: string | null;
  paymentMethod: PaymentMethod;
  note: string | null;
  spentAt: string;
  createdAt: string;
}

export interface CategoryBreakdown {
  categoryId: number;
  name: string;
  color: string;
  icon: string;
  amount: number;
  percentage: number;
}

export interface DashboardSummary {
  month: string;
  monthlyDailySpend: number;
  todaySpend: number;
  activeEventsRemaining: number;
  categoryBreakdown: CategoryBreakdown[];
  recentTransactions: Expense[];
  activeEvents: EventWithStats[];
}

export type ActiveTab = "overview" | "daily" | "events";
export type ExpenseTypeFilter = "all" | "daily" | "event";

export interface ExpenseFilters {
  type: ExpenseTypeFilter;
  eventId: number | null;
  categoryId: number | null;
  startDate: string;
  endDate: string;
  search: string;
}

export interface NewExpenseInput {
  title: string;
  amount: number;
  categoryId: number;
  eventId: number | null;
  paymentMethod: PaymentMethod;
  note: string | null;
  spentAt: string;
}

export interface NewEventInput {
  name: string;
  description: string | null;
  totalBudget: number;
  startDate: string;
  endDate: string | null;
  status?: EventStatus;
}

export interface EventPatch {
  name?: string;
  description?: string | null;
  totalBudget?: number;
  startDate?: string;
  endDate?: string | null;
  status?: EventStatus;
}
