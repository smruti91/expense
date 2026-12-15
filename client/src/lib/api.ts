import { demoApi } from "./demo";
import type {
  AuthUser,
  Category,
  DashboardSummary,
  EventPatch,
  EventWithStats,
  Expense,
  ExpenseFilters,
  NewEventInput,
  NewExpenseInput,
} from "@/types";

const BASE_URL = import.meta.env.VITE_API_URL ?? "/api";
const DEMO_MODE = import.meta.env.VITE_DEMO_MODE === "true";
const DEMO_USER: AuthUser = {
  id: 0,
  name: "Demo User",
  email: "demo@example.com",
};

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${BASE_URL}${path}`, {
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    ...init,
  });

  if (response.status === 401 && !path.startsWith("/auth/")) {
    window.dispatchEvent(new CustomEvent("auth:unauthorized"));
  }

  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    try {
      const body = (await response.json()) as { error?: string };
      if (body.error) message = body.error;
    } catch {
      // Non-JSON error body — keep the generic status message.
    }
    throw new Error(message);
  }

  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

function expenseQuery(filters: Partial<ExpenseFilters>): string {
  const params = new URLSearchParams();
  if (filters.type && filters.type !== "all") params.set("type", filters.type);
  if (filters.eventId) params.set("eventId", String(filters.eventId));
  if (filters.categoryId) params.set("categoryId", String(filters.categoryId));
  if (filters.startDate) params.set("startDate", filters.startDate);
  if (filters.endDate) params.set("endDate", filters.endDate);
  if (filters.search?.trim()) params.set("q", filters.search.trim());
  const query = params.toString();
  return query ? `?${query}` : "";
}

export const api = {
  auth: {
    me: (): Promise<AuthUser> =>
      DEMO_MODE
        ? Promise.resolve(DEMO_USER)
        : request<AuthUser>("/auth/me"),

    login: (email: string, password: string): Promise<AuthUser> =>
      DEMO_MODE
        ? Promise.resolve(DEMO_USER)
        : request<{ user: AuthUser }>("/auth/login", {
            method: "POST",
            body: JSON.stringify({ email, password }),
          }).then((result) => result.user),

    register: (
      name: string,
      email: string,
      password: string,
    ): Promise<AuthUser> =>
      DEMO_MODE
        ? Promise.resolve(DEMO_USER)
        : request<{ user: AuthUser }>("/auth/register", {
            method: "POST",
            body: JSON.stringify({ name, email, password }),
          }).then((result) => result.user),

    logout: async (): Promise<void> => {
      if (DEMO_MODE) return;
      await request("/auth/logout", { method: "POST" });
    },
  },

  getCategories: (): Promise<Category[]> =>
    DEMO_MODE ? demoApi.getCategories() : request<Category[]>("/categories"),

  createCategory: (name: string, color: string, icon = "tag"): Promise<Category> =>
    DEMO_MODE
      ? Promise.reject(new Error("Category creation is unavailable in demo mode"))
      : request<Category>("/categories", {
          method: "POST",
          body: JSON.stringify({ name, color, icon, type: "both" }),
        }),

  getEvents: (): Promise<EventWithStats[]> =>
    DEMO_MODE ? demoApi.getEvents() : request<EventWithStats[]>("/events"),

  createEvent: (input: NewEventInput): Promise<EventWithStats> =>
    DEMO_MODE
      ? demoApi.createEvent(input)
      : request<EventWithStats>("/events", {
          method: "POST",
          body: JSON.stringify(input),
        }),

  updateEvent: (id: number, patch: EventPatch): Promise<EventWithStats> =>
    DEMO_MODE
      ? demoApi.updateEvent(id, patch)
      : request<EventWithStats>(`/events/${id}`, {
          method: "PATCH",
          body: JSON.stringify(patch),
        }),

  getExpenses: (filters: Partial<ExpenseFilters> = {}): Promise<Expense[]> =>
    DEMO_MODE
      ? demoApi.getExpenses(filters)
      : request<Expense[]>(`/expenses${expenseQuery(filters)}`),

  createExpense: (input: NewExpenseInput): Promise<Expense> =>
    DEMO_MODE
      ? demoApi.createExpense(input)
      : request<Expense>("/expenses", {
          method: "POST",
          body: JSON.stringify(input),
        }),

  deleteExpense: async (id: number): Promise<void> => {
    if (DEMO_MODE) return demoApi.deleteExpense(id);
    await request(`/expenses/${id}`, { method: "DELETE" });
  },

  getDashboardSummary: (month: string): Promise<DashboardSummary> =>
    DEMO_MODE
      ? demoApi.getDashboardSummary(month)
      : request<DashboardSummary>(`/dashboard/summary?month=${month}`),
};

export const isDemoMode = DEMO_MODE;
