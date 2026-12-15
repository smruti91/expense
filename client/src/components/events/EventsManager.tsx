import { useEffect, useState, type FormEvent } from "react";
import {
  ArrowRight,
  CalendarDays,
  Check,
  PartyPopper,
  Plus,
  Receipt,
  RotateCcw,
} from "lucide-react";

import {
  BudgetProgress,
  EmptyState,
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
import { Textarea } from "@/components/ui/textarea";
import {
  formatCompactCurrency,
  formatCurrency,
  formatDate,
  todayInputValue,
} from "@/lib/format";
import { useExpenseStore } from "@/store/useExpenseStore";
import type { EventStatus, NewEventInput } from "@/types";
import { cn } from "@/lib/utils";

function NewEventDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const createEvent = useExpenseStore((state) => state.createEvent);
  const isMutating = useExpenseStore((state) => state.isMutating);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [budget, setBudget] = useState("");
  const [startDate, setStartDate] = useState(todayInputValue());
  const [endDate, setEndDate] = useState("");
  const [status, setStatus] = useState<EventStatus>("active");

  useEffect(() => {
    if (open) {
      setName("");
      setDescription("");
      setBudget("");
      setStartDate(todayInputValue());
      setEndDate("");
      setStatus("active");
    }
  }, [open]);

  const valid = name.trim() && Number(budget) > 0 && startDate;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!valid) return;
    const input: NewEventInput = {
      name: name.trim(),
      description: description.trim() || null,
      totalBudget: Math.round(Number(budget) * 100) / 100,
      startDate: new Date(`${startDate}T00:00:00`).toISOString(),
      endDate: endDate ? new Date(`${endDate}T23:59:59`).toISOString() : null,
      status,
    };
    void createEvent(input).then((created) => {
      if (created) onOpenChange(false);
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <PartyPopper className="size-5" />
            New event budget
          </DialogTitle>
          <DialogDescription>
            Give a trip or function its own budget and keep its spending separate.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="event-name">Event name</Label>
            <Input
              id="event-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="e.g. Goa Beach Trip"
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="event-budget">Total budget (₹)</Label>
            <Input
              id="event-budget"
              type="number"
              min="1"
              step="0.01"
              value={budget}
              onChange={(event) => setBudget(event.target.value)}
              placeholder="50000"
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="event-start">Start date</Label>
              <Input
                id="event-start"
                type="date"
                value={startDate}
                onChange={(event) => setStartDate(event.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="event-end">End date</Label>
              <Input
                id="event-end"
                type="date"
                value={endDate}
                onChange={(event) => setEndDate(event.target.value)}
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Status</Label>
            <Select value={status} onValueChange={(value) => setStatus(value as EventStatus)}>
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
          <div className="space-y-1.5">
            <Label htmlFor="event-description">Description (optional)</Label>
            <Textarea
              id="event-description"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="A few words about the event…"
            />
          </div>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={!valid || isMutating}>
              {isMutating ? "Creating…" : "Create event"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function EventsManager() {
  const events = useExpenseStore((state) => state.events);
  const isLoading = useExpenseStore((state) => state.isLoading);
  const isMutating = useExpenseStore((state) => state.isMutating);
  const selectEvent = useExpenseStore((state) => state.selectEvent);
  const openQuickAdd = useExpenseStore((state) => state.openQuickAdd);
  const updateEvent = useExpenseStore((state) => state.updateEvent);
  const [dialogOpen, setDialogOpen] = useState(false);

  const activeCount = events.filter((event) => event.status === "active").length;
  const totalBudget = events.reduce((sum, event) => sum + event.totalBudget, 0);
  const totalSpent = events.reduce((sum, event) => sum + event.spentAmount, 0);

  return (
    <div className="space-y-5">
      <Card>
        <CardHeader className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <CardTitle>Event budgets</CardTitle>
            <p className="mt-1 text-xs text-muted-foreground">
              {activeCount} active · {formatCurrency(totalSpent)} spent of {formatCurrency(totalBudget)}
            </p>
          </div>
          <Button size="sm" onClick={() => setDialogOpen(true)}>
            <Plus />
            New event
          </Button>
        </CardHeader>
      </Card>

      {events.length === 0 && !isLoading ? (
        <EmptyState
          icon={PartyPopper}
          title="No events yet"
          description="Create an event to track a trip, wedding or function against its own budget."
          action={
            <Button size="sm" onClick={() => setDialogOpen(true)}>
              <Plus />
              Create your first event
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {events.map((event) => {
            const overBudget = event.percentage >= 100;
            const warning = event.percentage >= 80;
            return (
              <Card
                key={event.id}
                className={cn(
                  "gap-4 transition-shadow hover:shadow-md",
                  event.status === "completed" && "opacity-80",
                )}
              >
                <CardHeader className="flex-row items-start justify-between gap-2">
                  <div className="min-w-0">
                    <CardTitle className="truncate text-base">{event.name}</CardTitle>
                    <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                      <CalendarDays className="size-3" />
                      {formatDate(event.startDate)}
                      {event.endDate && ` – ${formatDate(event.endDate)}`}
                    </p>
                  </div>
                  <span
                    className={cn(
                      "rounded-full px-2 py-0.5 text-[10px] font-semibold tracking-wide uppercase",
                      event.status === "active"
                        ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                        : "bg-muted text-muted-foreground",
                    )}
                  >
                    {event.status}
                  </span>
                </CardHeader>
                <CardContent className="space-y-4">
                  <p className="line-clamp-2 min-h-8 text-xs text-muted-foreground">
                    {event.description || "No description added."}
                  </p>

                  <div>
                    <div className="mb-2 flex items-baseline justify-between">
                      <span className="text-xl font-semibold tabular-nums">
                        {formatCurrency(event.remainingBudget)}
                      </span>
                      <span
                        className={cn(
                          "text-xs font-medium tabular-nums",
                          overBudget
                            ? "text-red-600 dark:text-red-400"
                            : warning
                              ? "text-amber-600 dark:text-amber-400"
                              : "text-muted-foreground",
                        )}
                      >
                        {event.percentage}% used
                      </span>
                    </div>
                    <BudgetProgress value={event.percentage} />
                    <div className="mt-2 flex items-center justify-between text-xs text-muted-foreground">
                      <span className="tabular-nums">
                        {formatCompactCurrency(event.spentAmount)} spent
                      </span>
                      <span className="tabular-nums">
                        {formatCompactCurrency(event.totalBudget)} budget
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 border-t pt-3">
                    <Button size="sm" onClick={() => selectEvent(event.id)} className="flex-1">
                      Open details
                      <ArrowRight />
                    </Button>
                    <Button
                      size="icon-sm"
                      variant="outline"
                      onClick={() => openQuickAdd(event.id)}
                      aria-label="Add event expense"
                    >
                      <Receipt />
                    </Button>
                    <Button
                      size="icon-sm"
                      variant="outline"
                      disabled={isMutating}
                      onClick={() =>
                        void updateEvent(event.id, {
                          status: event.status === "active" ? "completed" : "active",
                        })
                      }
                      aria-label={
                        event.status === "active" ? "Mark completed" : "Reactivate"
                      }
                    >
                      {event.status === "active" ? <Check /> : <RotateCcw />}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <NewEventDialog open={dialogOpen} onOpenChange={setDialogOpen} />
    </div>
  );
}
