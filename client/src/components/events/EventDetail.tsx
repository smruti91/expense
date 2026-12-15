import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  ArrowLeft,
  CalendarDays,
  Check,
  PartyPopper,
  Pencil,
  Plus,
  Receipt,
  RotateCcw,
  Trash2,
  TrendingDown,
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import {
  BudgetProgress,
  CategoryBadge,
  EmptyState,
  KpiCard,
  PaymentBadge,
} from "@/components/common/widgets";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { api } from "@/lib/api";
import {
  formatCompactCurrency,
  formatCurrency,
  formatDate,
  formatDateTime,
  formatShortDate,
} from "@/lib/format";
import { useExpenseStore } from "@/store/useExpenseStore";
import type { EventStatus, Expense } from "@/types";
import { cn } from "@/lib/utils";

function EditEventDialog({
  open,
  onOpenChange,
  eventId,
  budget,
  status,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  eventId: number;
  budget: number;
  status: EventStatus;
}) {
  const updateEvent = useExpenseStore((state) => state.updateEvent);
  const isMutating = useExpenseStore((state) => state.isMutating);
  const [value, setValue] = useState(String(budget));
  const [nextStatus, setNextStatus] = useState<EventStatus>(status);

  useEffect(() => {
    if (open) {
      setValue(String(budget));
      setNextStatus(status);
    }
  }, [open, budget, status]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!(Number(value) > 0)) return;
    void updateEvent(eventId, {
      totalBudget: Math.round(Number(value) * 100) / 100,
      status: nextStatus,
    }).then(() => onOpenChange(false));
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Edit event budget</DialogTitle>
          <DialogDescription>
            Update the budget or close out this event.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="edit-budget">Total budget (₹)</Label>
            <Input
              id="edit-budget"
              type="number"
              min="1"
              step="0.01"
              value={value}
              onChange={(event) => setValue(event.target.value)}
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label>Status</Label>
            <Select
              value={nextStatus}
              onValueChange={(value) => setNextStatus(value as EventStatus)}
            >
              <SelectTrigger className="w-full">
                <SelectValue>
                  {(value) => (value === "active" ? "Active" : "Completed")}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="active" label="Active">Active</SelectItem>
                <SelectItem value="completed" label="Completed">Completed</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={isMutating || !(Number(value) > 0)}>
              Save changes
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function EventDetail() {
  const selectedEventId = useExpenseStore((state) => state.selectedEventId);
  const events = useExpenseStore((state) => state.events);
  const selectEvent = useExpenseStore((state) => state.selectEvent);
  const openQuickAdd = useExpenseStore((state) => state.openQuickAdd);
  const updateEvent = useExpenseStore((state) => state.updateEvent);
  const deleteExpense = useExpenseStore((state) => state.deleteExpense);
  const isMutating = useExpenseStore((state) => state.isMutating);
  const event = events.find((item) => item.id === selectedEventId);

  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(false);
  const [editing, setEditing] = useState(false);

  useEffect(() => {
    if (!selectedEventId) return;
    let cancelled = false;
    setLoading(true);
    void api
      .getExpenses({ eventId: selectedEventId, type: "event" })
      .then((rows) => {
        if (!cancelled) setExpenses(rows);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedEventId, event?.spentAmount]);

  const burnDown = useMemo(() => {
    const sorted = [...expenses].sort((a, b) => a.spentAt.localeCompare(b.spentAt));
    let running = 0;
    return sorted.map((expense) => {
      running += expense.amount;
      return {
        date: formatShortDate(expense.spentAt),
        spent: Math.round(running * 100) / 100,
        remaining: Math.round(((event?.totalBudget ?? 0) - running) * 100) / 100,
      };
    });
  }, [expenses, event]);

  const categorySplit = useMemo(() => {
    const grouped = new Map<string, { name: string; color: string; icon: string; amount: number }>();
    expenses.forEach((expense) => {
      const current = grouped.get(expense.categoryName);
      grouped.set(expense.categoryName, {
        name: expense.categoryName,
        color: expense.categoryColor,
        icon: expense.categoryIcon,
        amount: (current?.amount ?? 0) + expense.amount,
      });
    });
    const values = [...grouped.values()];
    const total = values.reduce((sum, item) => sum + item.amount, 0);
    return values.map((item) => ({ ...item, percentage: total ? Math.round(item.amount * 1000 / total) / 10 : 0 }));
  }, [expenses]);

  if (!event) {
    return (
      <EmptyState
        icon={PartyPopper}
        title="Event not found"
        description="It may have been removed. Head back to the events list."
        action={
          <Button size="sm" onClick={() => selectEvent(null)}>
            Back to events
          </Button>
        }
      />
    );
  }

  const overBudget = event.percentage >= 100;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="outline" size="sm" onClick={() => selectEvent(null)}>
          <ArrowLeft />
          All events
        </Button>
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-xl font-semibold">{event.name}</h2>
          <p className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <span className="flex items-center gap-1">
              <CalendarDays className="size-3" />
              {formatDate(event.startDate)}
              {event.endDate && ` – ${formatDate(event.endDate)}`}
            </span>
            <span>·</span>
            <span
              className={cn(
                "font-medium",
                event.status === "active"
                  ? "text-emerald-600 dark:text-emerald-400"
                  : "text-muted-foreground",
              )}
            >
              {event.status}
            </span>
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={() => setEditing(true)}>
          <Pencil />
          Edit budget
        </Button>
        <Button
          size="sm"
          onClick={() => openQuickAdd(event.id)}
        >
          <Plus />
          Add expense
        </Button>
      </div>

      {event.description && (
        <p className="text-sm text-muted-foreground">{event.description}</p>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        <KpiCard
          title="Total budget"
          value={formatCurrency(event.totalBudget)}
          subtitle={`${event.expenseCount} expense${event.expenseCount === 1 ? "" : "s"}`}
          icon={PartyPopper}
        />
        <KpiCard
          title="Spent so far"
          value={formatCurrency(event.spentAmount)}
          subtitle={`${event.percentage}% of budget`}
          icon={TrendingDown}
          tone={overBudget ? "warning" : "default"}
        />
        <KpiCard
          title="Remaining"
          value={formatCurrency(event.remainingBudget)}
          subtitle={overBudget ? "Over budget" : "Still available"}
          icon={Check}
          tone={overBudget ? "warning" : "success"}
        />
      </div>

      <Card>
        <CardContent className="pt-5">
          <div className="mb-2 flex items-center justify-between text-sm">
            <span className="font-medium">Budget burn</span>
            <span className="tabular-nums text-muted-foreground">
              {formatCurrency(event.spentAmount)} / {formatCurrency(event.totalBudget)}
            </span>
          </div>
          <BudgetProgress value={event.percentage} showLabel />
        </CardContent>
      </Card>

      <div className="grid gap-5 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardHeader>
            <CardTitle>Cumulative spend</CardTitle>
            <p className="mt-1 text-xs text-muted-foreground">
              Running total against the event budget over time
            </p>
          </CardHeader>
          <CardContent>
            {burnDown.length === 0 ? (
              <EmptyState
                icon={Receipt}
                title="No expenses yet"
                description="Add an expense to see the burn-down chart."
              />
            ) : (
              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={burnDown}
                    margin={{ top: 8, right: 8, left: -12, bottom: 0 }}
                  >
                    <defs>
                      <linearGradient id="spentFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#f97316" stopOpacity={0.35} />
                        <stop offset="95%" stopColor="#f97316" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="remainingFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#10b981" stopOpacity={0.25} />
                        <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} className="stroke-border" />
                    <XAxis dataKey="date" tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
                    <YAxis
                      tickFormatter={(value) => formatCompactCurrency(Number(value))}
                      tick={{ fontSize: 11 }}
                      tickLine={false}
                      axisLine={false}
                      width={70}
                    />
                    <Tooltip formatter={(value) => formatCurrency(Number(value))} />
                    <Area
                      type="monotone"
                      dataKey="spent"
                      name="Spent"
                      stroke="#f97316"
                      fill="url(#spentFill)"
                      strokeWidth={2}
                    />
                    <Area
                      type="monotone"
                      dataKey="remaining"
                      name="Remaining"
                      stroke="#10b981"
                      fill="url(#remainingFill)"
                      strokeWidth={2}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Category split</CardTitle>
          </CardHeader>
          <CardContent>
            {categorySplit.length === 0 ? (
              <p className="text-sm text-muted-foreground">No data yet.</p>
            ) : (
              <>
                <div className="relative h-44">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={categorySplit}
                        dataKey="amount"
                        nameKey="name"
                        innerRadius={48}
                        outerRadius={72}
                        paddingAngle={3}
                        stroke="none"
                      >
                        {categorySplit.map((item) => (
                          <Cell key={item.name} fill={item.color} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(value) => formatCurrency(Number(value))} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="mt-3 space-y-2">
                  {categorySplit.map((item) => (
                    <div key={item.name} className="flex items-center gap-2 text-sm">
                      <span className="size-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                      <span className="flex-1 truncate">{item.name}</span>
                      <span className="tabular-nums text-muted-foreground">
                        {formatCurrency(item.amount)}
                      </span>
                      <span className="w-11 text-right text-xs text-muted-foreground">
                        {item.percentage}%
                      </span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <CardTitle>Event expenses</CardTitle>
          <Button size="sm" variant="outline" onClick={() => openQuickAdd(event.id)}>
            <Plus />
            Add
          </Button>
        </CardHeader>
        <CardContent className="px-0">
          {expenses.length === 0 && !loading ? (
            <div className="p-5">
              <EmptyState
                icon={Receipt}
                title="No event expenses"
                description="Log travel, venue, gifts or anything else tied to this event."
              />
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="pl-5">Date</TableHead>
                  <TableHead>Title</TableHead>
                  <TableHead className="hidden sm:table-cell">Category</TableHead>
                  <TableHead className="hidden md:table-cell">Payment</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                  <TableHead className="w-10 pr-5" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {expenses.map((expense) => (
                  <TableRow key={expense.id}>
                    <TableCell className="pl-5 text-xs text-muted-foreground">
                      {formatDateTime(expense.spentAt)}
                    </TableCell>
                    <TableCell className="font-medium">{expense.title}</TableCell>
                    <TableCell className="hidden sm:table-cell">
                      <CategoryBadge
                        name={expense.categoryName}
                        color={expense.categoryColor}
                        icon={expense.categoryIcon}
                      />
                    </TableCell>
                    <TableCell className="hidden md:table-cell">
                      <PaymentBadge method={expense.paymentMethod} />
                    </TableCell>
                    <TableCell className="text-right font-semibold tabular-nums">
                      {formatCurrency(expense.amount)}
                    </TableCell>
                    <TableCell className="pr-5 text-right">
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        className="text-muted-foreground hover:text-destructive"
                        onClick={() => {
                          void deleteExpense(expense.id);
                          setExpenses((rows) => rows.filter((row) => row.id !== expense.id));
                        }}
                        aria-label={`Delete ${expense.title}`}
                      >
                        <Trash2 />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <div className="flex justify-end gap-2">
        <Button
          variant="outline"
          size="sm"
          disabled={isMutating}
          onClick={() =>
            void updateEvent(event.id, {
              status: event.status === "active" ? "completed" : "active",
            })
          }
        >
          {event.status === "active" ? <Check /> : <RotateCcw />}
          {event.status === "active" ? "Mark completed" : "Reactivate event"}
        </Button>
      </div>

      <EditEventDialog
        open={editing}
        onOpenChange={setEditing}
        eventId={event.id}
        budget={event.totalBudget}
        status={event.status}
      />
    </div>
  );
}
