import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import { api } from "@/lib/api";
import { currentMonthKey, todayInputValue } from "@/lib/format";
import type {
  ActiveTab,
  Category,
  DashboardSummary,
  EventPatch,
  EventWithStats,
  Expense,
  ExpenseFilters,
  NewEventInput,
  NewExpenseInput,
} from "@/types";

const defaultFilters: ExpenseFilters = {
  type: "all",
  eventId: null,
  categoryId: null,
  startDate: "",
  endDate: "",
  search: "",
};

const errorMessage = (error: unknown): string =>
  error instanceof Error ? error.message : "Something went wrong";

function withOptimisticExpense(
  summary: DashboardSummary | null,
  expense: Expense,
): DashboardSummary | null {
  if (!summary) return summary;
  const inMonth = expense.spentAt.slice(0, 7) === summary.month;
  const isDaily = expense.eventId == null;
  const isToday = expense.spentAt.slice(0, 10) === todayInputValue();

  const existing = summary.categoryBreakdown.find(
    (item) => item.categoryId === expense.categoryId,
  );
  const breakdown = isDaily && inMonth
    ? existing
      ? summary.categoryBreakdown.map((item) =>
          item.categoryId === expense.categoryId
            ? { ...item, amount: item.amount + expense.amount }
            : item,
        )
      : [
          ...summary.categoryBreakdown,
          {
            categoryId: expense.categoryId,
            name: expense.categoryName,
            color: expense.categoryColor,
            icon: expense.categoryIcon,
            amount: expense.amount,
            percentage: 0,
          },
        ]
    : summary.categoryBreakdown;

  const breakdownTotal = breakdown.reduce((sum, item) => sum + item.amount, 0);

  return {
    ...summary,
    monthlyDailySpend:
      summary.monthlyDailySpend + (isDaily && inMonth ? expense.amount : 0),
    todaySpend: summary.todaySpend + (isDaily && isToday ? expense.amount : 0),
    categoryBreakdown: breakdown.map((item) => ({
      ...item,
      percentage:
        breakdownTotal > 0
          ? Math.round((item.amount / breakdownTotal) * 1000) / 10
          : 0,
    })),
    recentTransactions: [expense, ...summary.recentTransactions].slice(0, 8),
  };
}

interface Preferences {
  selectedMonth: string;
  activeTab: ActiveTab;
  selectedEventId: number | null;
  filters: ExpenseFilters;
}

interface ExpenseStore extends Preferences {
  expenses: Expense[];
  events: EventWithStats[];
  categories: Category[];
  dashboardSummary: DashboardSummary | null;
  isLoading: boolean;
  isMutating: boolean;
  error: string | null;
  quickAddOpen: boolean;
  quickAddEventId: number | null;

  bootstrap: () => Promise<void>;
  setActiveTab: (tab: ActiveTab) => void;
  setSelectedMonth: (month: string) => Promise<void>;
  selectEvent: (id: number | null) => void;
  setFilter: <K extends keyof ExpenseFilters>(
    key: K,
    value: ExpenseFilters[K],
  ) => Promise<void>;
  resetFilters: () => Promise<void>;
  openQuickAdd: (eventId?: number | null) => void;
  closeQuickAdd: () => void;
  clearError: () => void;
  refreshDashboard: () => Promise<void>;
  refreshExpenses: () => Promise<void>;
  refreshEvents: () => Promise<void>;
  addExpense: (input: NewExpenseInput) => Promise<boolean>;
  deleteExpense: (id: number) => Promise<void>;
  createEvent: (input: NewEventInput) => Promise<EventWithStats | null>;
  updateEvent: (id: number, patch: EventPatch) => Promise<void>;
}

export const useExpenseStore = create<ExpenseStore>()(
  persist(
    (set, get) => ({
      selectedMonth: currentMonthKey(),
      activeTab: "overview",
      selectedEventId: null,
      filters: defaultFilters,

      expenses: [],
      events: [],
      categories: [],
      dashboardSummary: null,
      isLoading: false,
      isMutating: false,
      error: null,
      quickAddOpen: false,
      quickAddEventId: null,

      bootstrap: async () => {
        if (get().isLoading) return;
        set({ isLoading: true, error: null });
        try {
          const { selectedMonth, filters } = get();
          const [categories, events, dashboardSummary, expenses] =
            await Promise.all([
              api.getCategories(),
              api.getEvents(),
              api.getDashboardSummary(selectedMonth),
              api.getExpenses(filters),
            ]);
          set({
            categories,
            events,
            dashboardSummary,
            expenses,
            isLoading: false,
          });
        } catch (error) {
          set({ isLoading: false, error: errorMessage(error) });
        }
      },

      setActiveTab: (activeTab) => set({ activeTab, selectedEventId: null }),

      setSelectedMonth: async (selectedMonth) => {
        set({ selectedMonth });
        await Promise.all([get().refreshDashboard(), get().refreshExpenses()]);
      },

      selectEvent: (selectedEventId) =>
        set({ selectedEventId, activeTab: "events", quickAddOpen: false }),

      setFilter: async (key, value) => {
        set((state) => ({ filters: { ...state.filters, [key]: value } }));
        await get().refreshExpenses();
      },

      resetFilters: async () => {
        set({ filters: defaultFilters });
        await get().refreshExpenses();
      },

      openQuickAdd: (eventId = null) =>
        set({ quickAddOpen: true, quickAddEventId: eventId }),
      closeQuickAdd: () => set({ quickAddOpen: false, quickAddEventId: null }),
      clearError: () => set({ error: null }),

      refreshDashboard: async () => {
        try {
          const summary = await api.getDashboardSummary(get().selectedMonth);
          set({ dashboardSummary: summary, error: null });
        } catch (error) {
          set({ error: errorMessage(error) });
        }
      },

      refreshExpenses: async () => {
        try {
          const expenses = await api.getExpenses(get().filters);
          set({ expenses, error: null });
        } catch (error) {
          set({ error: errorMessage(error) });
        }
      },

      refreshEvents: async () => {
        try {
          const events = await api.getEvents();
          set({ events, error: null });
        } catch (error) {
          set({ error: errorMessage(error) });
        }
      },

      addExpense: async (input) => {
        const { categories, events } = get();
        const category = categories.find((item) => item.id === input.categoryId);
        const event = events.find((item) => item.id === input.eventId);
        const tempId = -Date.now();
        const optimistic: Expense = {
          id: tempId,
          title: input.title,
          amount: input.amount,
          categoryId: input.categoryId,
          categoryName: category?.name ?? "Other",
          categoryColor: category?.color ?? "#71717a",
          categoryIcon: category?.icon ?? "Tag",
          eventId: input.eventId,
          eventName: event?.name ?? null,
          paymentMethod: input.paymentMethod,
          note: input.note,
          spentAt: new Date(input.spentAt).toISOString(),
          createdAt: new Date().toISOString(),
        };

        const previousSummary = get().dashboardSummary;
        set((state) => ({
          expenses: [optimistic, ...state.expenses],
          dashboardSummary: withOptimisticExpense(
            state.dashboardSummary,
            optimistic,
          ),
          quickAddOpen: false,
          quickAddEventId: null,
          isMutating: true,
          error: null,
        }));

        try {
          const saved = await api.createExpense(input);
          set((state) => ({
            expenses: state.expenses.map((item) =>
              item.id === tempId ? saved : item,
            ),
            isMutating: false,
          }));
          await Promise.all([
            get().refreshDashboard(),
            get().refreshExpenses(),
            get().refreshEvents(),
          ]);
          return true;
        } catch (error) {
          set((state) => ({
            expenses: state.expenses.filter((item) => item.id !== tempId),
            dashboardSummary: previousSummary,
            isMutating: false,
            error: errorMessage(error),
          }));
          return false;
        }
      },

      deleteExpense: async (id) => {
        const previous = get().expenses.find((item) => item.id === id);
        const previousSummary = get().dashboardSummary;
        set((state) => ({
          expenses: state.expenses.filter((item) => item.id !== id),
          isMutating: true,
          error: null,
        }));

        try {
          await api.deleteExpense(id);
          set({ isMutating: false });
          await Promise.all([
            get().refreshDashboard(),
            get().refreshExpenses(),
            get().refreshEvents(),
          ]);
        } catch (error) {
          if (previous) {
            set((state) => ({
              expenses: [previous, ...state.expenses].sort((a, b) =>
                b.spentAt.localeCompare(a.spentAt),
              ),
              dashboardSummary: previousSummary,
              isMutating: false,
              error: errorMessage(error),
            }));
          } else {
            set({ isMutating: false, error: errorMessage(error) });
          }
        }
      },

      createEvent: async (input) => {
        set({ isMutating: true, error: null });
        try {
          const event = await api.createEvent(input);
          set((state) => ({
            events: [event, ...state.events],
            isMutating: false,
          }));
          await get().refreshDashboard();
          return event;
        } catch (error) {
          set({ isMutating: false, error: errorMessage(error) });
          return null;
        }
      },

      updateEvent: async (id, patch) => {
        const previous = get().events;
        set((state) => ({
          events: state.events.map((event) =>
            event.id === id ? { ...event, ...patch } : event,
          ),
          isMutating: true,
          error: null,
        }));
        try {
          const updated = await api.updateEvent(id, patch);
          set((state) => ({
            events: state.events.map((event) =>
              event.id === id ? updated : event,
            ),
            isMutating: false,
          }));
          await get().refreshDashboard();
        } catch (error) {
          set({ events: previous, isMutating: false, error: errorMessage(error) });
        }
      },
    }),
    {
      name: "expense-tracker-preferences",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        selectedMonth: state.selectedMonth,
        activeTab: state.activeTab,
        selectedEventId: state.selectedEventId,
        filters: state.filters,
      }),
    },
  ),
);
