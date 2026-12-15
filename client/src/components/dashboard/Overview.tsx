import {
  ArrowUpRight,
  CalendarDays,
  CircleDollarSign,
  Eye,
  PartyPopper,
  Receipt,
  Trash2,
  TrendingUp,
  Wallet,
} from "lucide-react";
import {
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
} from "recharts";

import {
  BudgetProgress,
  CategoryAvatar,
  CategoryBadge,
  EmptyState,
  KpiCard,
  PaymentBadge,
} from "@/components/common/widgets";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency, formatShortDate, monthLabel } from "@/lib/format";
import { useExpenseStore } from "@/store/useExpenseStore";

export function Overview() {
  const summary = useExpenseStore((state) => state.dashboardSummary);
  const events = useExpenseStore((state) => state.events);
  const isLoading = useExpenseStore((state) => state.isLoading);
  const openQuickAdd = useExpenseStore((state) => state.openQuickAdd);
  const selectEvent = useExpenseStore((state) => state.selectEvent);
  const setActiveTab = useExpenseStore((state) => state.setActiveTab);
  const deleteExpense = useExpenseStore((state) => state.deleteExpense);

  const breakdown = summary?.categoryBreakdown ?? [];
  const breakdownTotal = breakdown.reduce((sum, item) => sum + item.amount, 0);

  const byId = new Map(events.map((event) => [event.id, event]));

  if (!summary && isLoading) {
    return (
      <div className="grid gap-5 sm:grid-cols-3">
        {[0, 1, 2].map((index) => (
          <Card key={index} className="h-28 animate-pulse bg-muted/50" />
        ))}
      </div>
    );
  }

  if (!summary) return null;

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <KpiCard
          title="This month's daily spend"
          value={formatCurrency(summary.monthlyDailySpend)}
          subtitle={monthLabel(summary.month)}
          icon={Wallet}
          tone="default"
        />
        <KpiCard
          title="Today's spend"
          value={formatCurrency(summary.todaySpend)}
          subtitle="Daily expenses logged today"
          icon={TrendingUp}
          tone="warning"
        />
        <KpiCard
          title="Active events remaining"
          value={formatCurrency(summary.activeEventsRemaining)}
          subtitle={`${summary.activeEvents.length} active event${summary.activeEvents.length === 1 ? "" : "s"}`}
          icon={CircleDollarSign}
          tone="success"
        />
      </div>

      <div className="grid gap-5 lg:grid-cols-5">
        <Card className="lg:col-span-2">
          <CardHeader className="flex-row items-center justify-between">
            <div>
              <CardTitle>Spending by category</CardTitle>
              <p className="mt-1 text-xs text-muted-foreground">
                Daily expenses · {monthLabel(summary.month)}
              </p>
            </div>
            <TrendingUp className="size-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {breakdown.length === 0 ? (
              <EmptyState
                icon={Receipt}
                title="No spending yet"
                description="Add a daily expense to see where your money goes."
                action={
                  <Button size="sm" onClick={() => openQuickAdd()}>
                    Add expense
                  </Button>
                }
              />
            ) : (
              <>
                <div className="relative h-56">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={breakdown}
                        dataKey="amount"
                        nameKey="name"
                        innerRadius={62}
                        outerRadius={92}
                        paddingAngle={3}
                        stroke="none"
                      >
                        {breakdown.map((entry) => (
                          <Cell key={entry.categoryId} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip
                        formatter={(value) => formatCurrency(Number(value))}
                        contentStyle={{
                          borderRadius: 8,
                          border: "1px solid var(--border)",
                          fontSize: 12,
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-xs text-muted-foreground">Total</span>
                    <span className="text-lg font-semibold tabular-nums">
                      {formatCurrency(breakdownTotal)}
                    </span>
                  </div>
                </div>
                <div className="mt-4 grid gap-2">
                  {breakdown.map((item) => (
                    <div
                      key={item.categoryId}
                      className="flex items-center gap-2 text-sm"
                    >
                      <span
                        className="size-2.5 rounded-full"
                        style={{ backgroundColor: item.color }}
                      />
                      <span className="flex-1 truncate">{item.name}</span>
                      <span className="tabular-nums text-muted-foreground">
                        {formatCurrency(item.amount)}
                      </span>
                      <span className="w-12 text-right text-xs text-muted-foreground tabular-nums">
                        {item.percentage}%
                      </span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-3">
          <CardHeader className="flex-row items-center justify-between">
            <div>
              <CardTitle>Active events</CardTitle>
              <p className="mt-1 text-xs text-muted-foreground">
                Budget burn across your trips & functions
              </p>
            </div>
            <Button variant="ghost" size="sm" onClick={() => setActiveTab("events")}>
              View all
              <ArrowUpRight />
            </Button>
          </CardHeader>
          <CardContent className="space-y-3">
            {summary.activeEvents.length === 0 ? (
              <EmptyState
                icon={PartyPopper}
                title="No active events"
                description="Create an event budget to track trips and functions separately."
                action={
                  <Button size="sm" onClick={() => setActiveTab("events")}>
                    Manage events
                  </Button>
                }
              />
            ) : (
              summary.activeEvents.map((event) => {
                const full = byId.get(event.id) ?? event;
                const tone =
                  full.percentage >= 80
                    ? "text-amber-600 dark:text-amber-400"
                    : "text-emerald-600 dark:text-emerald-400";
                return (
                  <button
                    key={event.id}
                    type="button"
                    onClick={() => selectEvent(event.id)}
                    className="w-full rounded-xl border bg-muted/30 p-3 text-left transition-colors hover:bg-muted/60"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">{event.name}</p>
                        <p className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
                          <CalendarDays className="size-3" />
                          {formatShortDate(event.startDate)}
                          {event.endDate && ` – ${formatShortDate(event.endDate)}`}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className={`text-sm font-semibold tabular-nums ${tone}`}>
                          {full.percentage}%
                        </p>
                        <p className="text-xs text-muted-foreground">used</p>
                      </div>
                    </div>
                    <div className="mt-3">
                      <BudgetProgress value={full.percentage} />
                    </div>
                    <div className="mt-2 flex items-center justify-between text-xs text-muted-foreground">
                      <span className="tabular-nums">
                        {formatCurrency(full.spentAmount)} / {formatCurrency(full.totalBudget)}
                      </span>
                      <span className="flex items-center gap-1 font-medium text-foreground">
                        <Eye className="size-3" />
                        {formatCurrency(full.remainingBudget)} left
                      </span>
                    </div>
                  </button>
                );
              })
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <CardTitle>Recent transactions</CardTitle>
          <Button variant="ghost" size="sm" onClick={() => setActiveTab("daily")}>
            All expenses
            <ArrowUpRight />
          </Button>
        </CardHeader>
        <CardContent>
          {summary.recentTransactions.length === 0 ? (
            <EmptyState
              icon={Receipt}
              title="Nothing logged yet"
              description="Your latest daily and event expenses will appear here."
              action={
                <Button size="sm" onClick={() => openQuickAdd()}>
                  Add expense
                </Button>
              }
            />
          ) : (
            <div className="divide-y">
              {summary.recentTransactions.map((expense) => (
                <div
                  key={expense.id}
                  className="flex items-center gap-3 py-2.5 first:pt-0 last:pb-0"
                >
                  <CategoryAvatar
                    color={expense.categoryColor}
                    icon={expense.categoryIcon}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{expense.title}</p>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5">
                      <CategoryBadge
                        name={expense.categoryName}
                        color={expense.categoryColor}
                        icon={expense.categoryIcon}
                      />
                      {expense.eventName && (
                        <span className="truncate text-xs text-muted-foreground">
                          · {expense.eventName}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="hidden sm:block">
                    <PaymentBadge method={expense.paymentMethod} />
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-semibold tabular-nums">
                      {formatCurrency(expense.amount)}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {formatShortDate(expense.spentAt)}
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => void deleteExpense(expense.id)}
                    aria-label={`Delete ${expense.title}`}
                    className="text-muted-foreground hover:text-destructive"
                  >
                    <Trash2 />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
