import type {
  Category,
  DashboardSummary,
  EventPatch,
  EventWithStats,
  Expense,
  ExpenseFilters,
  NewEventInput,
  NewExpenseInput,
} from "@/types";

/**
 * Opt-in demo dataset (`VITE_DEMO_MODE=true`). Mirrors the real API contract so
 * the whole UI can be explored without a Neon connection.
 */

let categories: Category[] = [
  { id: 1, name: "Food", type: "both", color: "#f97316", icon: "UtensilsCrossed" },
  { id: 2, name: "Groceries", type: "daily", color: "#84cc16", icon: "ShoppingCart" },
  { id: 3, name: "Travel", type: "both", color: "#0ea5e9", icon: "Plane" },
  { id: 4, name: "Utilities", type: "daily", color: "#8b5cf6", icon: "Zap" },
  { id: 5, name: "Shopping", type: "both", color: "#ec4899", icon: "ShoppingBag" },
  { id: 6, name: "Entertainment", type: "both", color: "#14b8a6", icon: "Film" },
  { id: 7, name: "Health", type: "daily", color: "#ef4444", icon: "HeartPulse" },
  { id: 8, name: "Education", type: "daily", color: "#6366f1", icon: "GraduationCap" },
  { id: 9, name: "Venue", type: "event", color: "#f59e0b", icon: "Building2" },
  { id: 10, name: "Decor", type: "event", color: "#a855f7", icon: "Sparkles" },
  { id: 11, name: "Gifts", type: "event", color: "#fb7185", icon: "Gift" },
  { id: 12, name: "Transport", type: "both", color: "#06b6d4", icon: "Car" },
  { id: 13, name: "Other", type: "both", color: "#71717a", icon: "Tag" },
];

const at = (daysAgo: number, hour = 10) => {
  const date = new Date();
  date.setDate(date.getDate() - daysAgo);
  date.setHours(hour, 15, 0, 0);
  return date.toISOString();
};

let events: EventWithStats[] = [
  {
    id: 1,
    name: "Goa Beach Trip",
    description: "Four nights with the college gang",
    totalBudget: 60000,
    startDate: at(12),
    endDate: at(-9),
    status: "active",
    createdAt: at(20),
    spentAmount: 0,
    remainingBudget: 0,
    percentage: 0,
    expenseCount: 0,
  },
  {
    id: 2,
    name: "Diwali Celebration",
    description: "Lights, sweets and a little too much shopping",
    totalBudget: 35000,
    startDate: at(8),
    endDate: at(-4),
    status: "active",
    createdAt: at(15),
    spentAmount: 0,
    remainingBudget: 0,
    percentage: 0,
    expenseCount: 0,
  },
  {
    id: 3,
    name: "Weekend Wedding",
    description: "Cousin's wedding in Jaipur",
    totalBudget: 85000,
    startDate: at(40),
    endDate: at(33),
    status: "completed",
    createdAt: at(45),
    spentAmount: 0,
    remainingBudget: 0,
    percentage: 0,
    expenseCount: 0,
  },
];

let expenses: Expense[] = [
  ["Morning chai & dosa", 180, 1, null, "UPI", 0],
  [" metros", 60, 12, null, "Card", 0],
  ["Weekly vegetables", 1240, 2, null, "UPI", 1],
  ["Cab to office", 320, 12, null, "UPI", 1],
  ["Netflix subscription", 649, 6, null, "Card", 2],
  ["Electricity bill", 2380, 4, null, "NetBanking", 3],
  ["Lunch with team", 860, 1, null, "UPI", 3],
  ["Pharmacy", 540, 7, null, "Cash", 4],
  ["Coffee beans", 780, 1, null, "Card", 5],
  ["New running shoes", 3299, 5, null, "Card", 6],
  ["Broadband", 999, 4, null, "NetBanking", 7],
  ["Movie night", 720, 6, null, "UPI", 8],
  ["Beach resort booking", 18500, 9, 1, "Card", 2],
  ["Flight tickets", 12400, 3, 1, "Card", 11],
  ["Seafood dinner", 3260, 1, 1, "UPI", 10],
  ["Scooter rental", 2400, 12, 1, "Cash", 9],
  ["Sunscreen & essentials", 1180, 5, 1, "UPI", 8],
  ["Diwali lights", 4200, 10, 2, "UPI", 5],
  ["Sweets & gifts", 6800, 11, 2, "Cash", 4],
  ["Puja decor", 2950, 10, 2, "UPI", 6],
  ["Wedding venue", 42000, 9, 3, "NetBanking", 35],
  ["Wedding outfit", 15500, 5, 3, "Card", 34],
  ["Gift hamper", 4600, 11, 3, "UPI", 33],
].map((row, index) => {
  const [title, amount, categoryId, eventId, paymentMethod, daysAgo] = row as [
    string,
    number,
    number,
    number | null,
    Expense["paymentMethod"],
    number,
  ];
  const category = categories.find((item) => item.id === categoryId)!;
  const event = events.find((item) => item.id === eventId) ?? null;
  return {
    id: index + 1,
    title: String(title).trim(),
    amount,
    categoryId,
    categoryName: category.name,
    categoryColor: category.color,
    categoryIcon: category.icon,
    eventId,
    eventName: event?.name ?? null,
    paymentMethod,
    note: null,
    spentAt: at(daysAgo),
    createdAt: at(daysAgo),
  };
});

function recomputeEvents() {
  events = events.map((event) => {
    const own = expenses.filter((item) => item.eventId === event.id);
    const spentAmount = own.reduce((sum, item) => sum + item.amount, 0);
    return {
      ...event,
      spentAmount,
      remainingBudget: Math.max(event.totalBudget - spentAmount, 0),
      percentage:
        event.totalBudget > 0
          ? Math.round((spentAmount / event.totalBudget) * 1000) / 10
          : 0,
      expenseCount: own.length,
    };
  });
}
recomputeEvents();

const matchesMonth = (iso: string, month: string) => iso.slice(0, 7) === month;

export const demoApi = {
  getCategories: async (): Promise<Category[]> => [...categories],

  getEvents: async (): Promise<EventWithStats[]> => {
    recomputeEvents();
    return [...events];
  },

  createEvent: async (input: NewEventInput): Promise<EventWithStats> => {
    const id = Math.max(0, ...events.map((item) => item.id)) + 1;
    const event: EventWithStats = {
      id,
      name: input.name,
      description: input.description,
      totalBudget: input.totalBudget,
      startDate: input.startDate,
      endDate: input.endDate,
      status: input.status ?? "active",
      createdAt: new Date().toISOString(),
      spentAmount: 0,
      remainingBudget: input.totalBudget,
      percentage: 0,
      expenseCount: 0,
    };
    events = [...events, event];
    return event;
  },

  updateEvent: async (id: number, patch: EventPatch): Promise<EventWithStats> => {
    events = events.map((event) =>
      event.id === id ? { ...event, ...patch } : event,
    );
    recomputeEvents();
    return events.find((event) => event.id === id)!;
  },

  getExpenses: async (filters: Partial<ExpenseFilters>): Promise<Expense[]> => {
    let result = [...expenses];
    if (filters.type === "daily") result = result.filter((e) => e.eventId == null);
    if (filters.type === "event") result = result.filter((e) => e.eventId != null);
    if (filters.eventId) result = result.filter((e) => e.eventId === filters.eventId);
    if (filters.categoryId)
      result = result.filter((e) => e.categoryId === filters.categoryId);
    if (filters.startDate)
      result = result.filter((e) => e.spentAt.slice(0, 10) >= filters.startDate!);
    if (filters.endDate)
      result = result.filter((e) => e.spentAt.slice(0, 10) <= filters.endDate!);
    if (filters.search) {
      const needle = filters.search.toLowerCase();
      result = result.filter((e) => e.title.toLowerCase().includes(needle));
    }
    return result.sort((a, b) => b.spentAt.localeCompare(a.spentAt));
  },

  createExpense: async (input: NewExpenseInput): Promise<Expense> => {
    recomputeEvents();
    const category = categories.find((item) => item.id === input.categoryId)!;
    const event = events.find((item) => item.id === input.eventId) ?? null;
    const expense: Expense = {
      id: Math.max(0, ...expenses.map((item) => item.id)) + 1,
      title: input.title,
      amount: input.amount,
      categoryId: input.categoryId,
      categoryName: category.name,
      categoryColor: category.color,
      categoryIcon: category.icon,
      eventId: input.eventId,
      eventName: event?.name ?? null,
      paymentMethod: input.paymentMethod,
      note: input.note,
      spentAt: new Date(input.spentAt).toISOString(),
      createdAt: new Date().toISOString(),
    };
    expenses = [expense, ...expenses];
    recomputeEvents();
    return expense;
  },

  deleteExpense: async (id: number): Promise<void> => {
    expenses = expenses.filter((item) => item.id !== id);
    recomputeEvents();
  },

  getDashboardSummary: async (month: string): Promise<DashboardSummary> => {
    recomputeEvents();
    const daily = expenses.filter(
      (item) => item.eventId == null && matchesMonth(item.spentAt, month),
    );
    const today = new Date().toISOString().slice(0, 10);
    const todaySpend = expenses
      .filter(
        (item) =>
          item.eventId == null && item.spentAt.slice(0, 10) === today,
      )
      .reduce((sum, item) => sum + item.amount, 0);

    const grouped = new Map<string, number>();
    daily.forEach((item) => {
      grouped.set(
        item.categoryName,
        (grouped.get(item.categoryName) ?? 0) + item.amount,
      );
    });
    const total = [...grouped.values()].reduce((sum, value) => sum + value, 0);
    const categoryBreakdown = [...grouped.entries()].map(([name, amount]) => {
      const category = categories.find((item) => item.name === name)!;
      return {
        categoryId: category.id,
        name: category.name,
        color: category.color,
        icon: category.icon,
        amount,
        percentage: total > 0 ? Math.round((amount / total) * 1000) / 10 : 0,
      };
    });

    const activeEvents = events.filter((item) => item.status === "active");

    return {
      month,
      monthlyDailySpend: daily.reduce((sum, item) => sum + item.amount, 0),
      todaySpend,
      activeEventsRemaining: activeEvents.reduce(
        (sum, item) => sum + item.remainingBudget,
        0,
      ),
      categoryBreakdown,
      recentTransactions: [...expenses]
        .sort((a, b) => b.spentAt.localeCompare(a.spentAt))
        .slice(0, 8),
      activeEvents,
    };
  },
};
