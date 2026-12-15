import { useState, type ReactNode } from "react";
import {
  ChevronLeft,
  ChevronRight,
  LayoutDashboard,
  LogOut,
  Menu,
  PartyPopper,
  Plus,
  Receipt,
  Wallet,
  X,
} from "lucide-react";

import { ErrorBanner } from "@/components/common/widgets";
import { QuickAdd } from "@/components/quick-add/QuickAdd";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { monthLabel, shiftMonth } from "@/lib/format";
import { useAuthStore } from "@/store/useAuthStore";
import { useExpenseStore } from "@/store/useExpenseStore";
import type { ActiveTab } from "@/types";
import { cn } from "@/lib/utils";

const NAV_ITEMS: { value: ActiveTab; label: string; icon: typeof LayoutDashboard }[] = [
  { value: "overview", label: "Overview", icon: LayoutDashboard },
  { value: "daily", label: "Daily Expenses", icon: Receipt },
  { value: "events", label: "Events", icon: PartyPopper },
];

function NavList({ onNavigate }: { onNavigate?: () => void }) {
  const activeTab = useExpenseStore((state) => state.activeTab);
  const setActiveTab = useExpenseStore((state) => state.setActiveTab);

  return (
    <nav className="flex flex-col gap-1">
      {NAV_ITEMS.map(({ value, label, icon: Icon }) => (
        <button
          key={value}
          type="button"
          onClick={() => {
            setActiveTab(value);
            onNavigate?.();
          }}
          className={cn(
            "flex h-9 items-center gap-2.5 rounded-lg px-3 text-sm font-medium transition-colors",
            activeTab === value
              ? "bg-linear-to-r from-sky-500 to-cyan-500 text-white shadow-md shadow-sky-500/30"
              : "text-slate-500 hover:bg-sky-100 hover:text-sky-700 dark:text-slate-400 dark:hover:bg-sky-500/15 dark:hover:text-sky-300",
          )}
        >
          <Icon className="size-4" />
          {label}
        </button>
      ))}
    </nav>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const selectedMonth = useExpenseStore((state) => state.selectedMonth);
  const setSelectedMonth = useExpenseStore((state) => state.setSelectedMonth);
  const openQuickAdd = useExpenseStore((state) => state.openQuickAdd);
  const error = useExpenseStore((state) => state.error);
  const clearError = useExpenseStore((state) => state.clearError);
  const activeTab = useExpenseStore((state) => state.activeTab);
  const selectedEventId = useExpenseStore((state) => state.selectedEventId);
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);

  const currentTitle =
    NAV_ITEMS.find((item) => item.value === activeTab)?.label ?? "Overview";

  return (
    <div className="min-h-dvh bg-linear-to-br from-sky-50 via-background to-cyan-50/60 dark:from-slate-950 dark:via-background dark:to-sky-950/30">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-60 flex-col border-r border-sky-200/70 bg-linear-to-b from-sky-100 via-white to-cyan-50 px-4 py-5 dark:border-slate-800 dark:from-slate-900 dark:via-slate-950 dark:to-slate-900 lg:flex">
        <div className="flex items-center gap-2.5 px-2 pb-6">
          <span className="flex size-9 items-center justify-center rounded-xl bg-linear-to-br from-sky-500 to-cyan-500 text-white shadow-md shadow-sky-500/30">
            <Wallet className="size-5" />
          </span>
          <div>
            <p className="text-sm leading-tight font-semibold text-sky-900 dark:text-sky-100">
              Paisa Tracker
            </p>
            <p className="text-xs text-sky-600/80 dark:text-sky-300/70">Daily & events</p>
          </div>
        </div>
        <p className="px-3 pb-2 text-[10px] font-semibold tracking-widest text-sky-500 uppercase dark:text-sky-400">
          Workspace
        </p>
        <NavList />
        <div className="mt-auto space-y-2">
          <div className="rounded-lg border border-sky-200/70 bg-sky-50/80 p-3 dark:border-slate-700 dark:bg-slate-800/60">
            <p className="truncate text-xs font-semibold text-sky-900 dark:text-sky-100">
              {user?.name ?? "Account"}
            </p>
            <p className="truncate text-[11px] text-sky-600/80 dark:text-sky-300/70">
              {user?.email ?? ""}
            </p>
          </div>
          <Button
            variant="ghost"
            size="sm"
            className="w-full justify-start text-sky-700 hover:bg-sky-100 dark:text-sky-300 dark:hover:bg-sky-500/15"
            onClick={() => void logout()}
          >
            <LogOut />
            Sign out
          </Button>
          <p className="px-2 text-[11px] text-muted-foreground">
            Amounts shown in Indian Rupees (₹).
          </p>
        </div>
      </aside>

      <div className="lg:pl-60">
        <header className="sticky top-0 z-30 border-b border-sky-200/70 bg-sky-50/85 backdrop-blur-md dark:border-slate-800 dark:bg-slate-950/85">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-2 px-4 py-3 sm:px-6">
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden"
              onClick={() => setMobileNavOpen((open) => !open)}
              aria-label="Toggle navigation"
            >
              {mobileNavOpen ? <X /> : <Menu />}
            </Button>

            <div className="mr-auto min-w-0">
              <h1 className="truncate text-base font-semibold sm:text-lg">
                {selectedEventId ? "Event Detail" : currentTitle}
              </h1>
              <p className="truncate text-xs text-muted-foreground">
                {monthLabel(selectedMonth)}
              </p>
            </div>

            <div className="flex items-center gap-1 rounded-lg border border-sky-200 bg-white/80 p-0.5 shadow-sm dark:border-slate-700 dark:bg-slate-900/80">
              <Button
                variant="ghost"
                size="icon-xs"
                onClick={() => void setSelectedMonth(shiftMonth(selectedMonth, -1))}
                aria-label="Previous month"
              >
                <ChevronLeft />
              </Button>
              <Input
                type="month"
                value={selectedMonth}
                onChange={(event) => {
                  if (event.target.value) void setSelectedMonth(event.target.value);
                }}
                className="h-6 w-32 border-0 bg-transparent px-0 text-center text-xs"
                aria-label="Select month"
              />
              <Button
                variant="ghost"
                size="icon-xs"
                onClick={() => void setSelectedMonth(shiftMonth(selectedMonth, 1))}
                aria-label="Next month"
              >
                <ChevronRight />
              </Button>
            </div>

            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden"
              onClick={() => void logout()}
              aria-label="Sign out"
            >
              <LogOut />
            </Button>

            <Button onClick={() => openQuickAdd()} size="sm" className="hidden sm:inline-flex">
              <Plus />
              Add expense
            </Button>
          </div>

          {mobileNavOpen && (
            <div className="border-t border-sky-200/70 px-4 py-3 lg:hidden dark:border-slate-800">
              <NavList onNavigate={() => setMobileNavOpen(false)} />
            </div>
          )}
        </header>

        <main className="mx-auto max-w-7xl space-y-5 px-4 py-5 pb-24 sm:px-6 sm:py-6 lg:pb-8">
          {error && <ErrorBanner message={error} onDismiss={clearError} />}
          {children}
        </main>
      </div>

      <Button
        size="icon"
        className="fixed right-5 bottom-5 z-30 size-13 rounded-full shadow-lg sm:hidden"
        onClick={() => openQuickAdd()}
        aria-label="Add expense"
      >
        <Plus className="size-6" />
      </Button>

      <QuickAdd />
    </div>
  );
}
