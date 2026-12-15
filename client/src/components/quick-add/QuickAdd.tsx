import { useEffect, useState, type FormEvent } from "react";
import { CalendarDays, PartyPopper, Plus, Wallet } from "lucide-react";

import { useIsMobile } from "@/hooks/useIsMobile";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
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
import { paymentIcons } from "@/lib/icons";
import { formatCurrency, todayInputValue } from "@/lib/format";
import { useExpenseStore } from "@/store/useExpenseStore";
import type { PaymentMethod } from "@/types";
import { cn } from "@/lib/utils";

const PAYMENT_METHODS: PaymentMethod[] = ["UPI", "Cash", "Card", "NetBanking"];

function ExpenseForm() {
  const categories = useExpenseStore((state) => state.categories);
  const events = useExpenseStore((state) => state.events);
  const quickAddEventId = useExpenseStore((state) => state.quickAddEventId);
  const addExpense = useExpenseStore((state) => state.addExpense);
  const isMutating = useExpenseStore((state) => state.isMutating);

  const [amount, setAmount] = useState("");
  const [title, setTitle] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("UPI");
  const [attachEvent, setAttachEvent] = useState(false);
  const [eventId, setEventId] = useState("");
  const [spentAt, setSpentAt] = useState(todayInputValue);
  const [note, setNote] = useState("");

  const activeEvents = events.filter((event) => event.status === "active");

  useEffect(() => {
    setAmount("");
    setTitle("");
    setCategoryId(categories[0] ? String(categories[0].id) : "");
    setPaymentMethod("UPI");
    setAttachEvent(quickAddEventId != null);
    setEventId(quickAddEventId != null ? String(quickAddEventId) : "");
    setSpentAt(todayInputValue());
    setNote("");
  }, [categories, quickAddEventId]);

  const amountNumber = Number(amount);
  const valid =
    Number.isFinite(amountNumber) &&
    amountNumber > 0 &&
    title.trim().length > 0 &&
    categoryId !== "" &&
    (!attachEvent || eventId !== "");

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!valid) return;
    void addExpense({
      title: title.trim(),
      amount: Math.round(amountNumber * 100) / 100,
      categoryId: Number(categoryId),
      eventId: attachEvent ? Number(eventId) : null,
      paymentMethod,
      note: note.trim() || null,
      spentAt: new Date(`${spentAt}T12:00:00`).toISOString(),
    });
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <div className="space-y-1.5">
        <Label htmlFor="quick-amount">Amount</Label>
        <div className="relative">
          <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-sm font-medium text-muted-foreground">
            ₹
          </span>
          <Input
            id="quick-amount"
            type="number"
            inputMode="decimal"
            min="0.01"
            step="0.01"
            autoFocus
            required
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
            placeholder="0.00"
            className="h-11 pl-7 text-xl font-semibold tabular-nums"
          />
        </div>
        {amountNumber > 0 && (
          <p className="text-xs text-muted-foreground">
            {formatCurrency(amountNumber)}
          </p>
        )}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="quick-title">What was it for?</Label>
        <Input
          id="quick-title"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="e.g. Lunch at the canteen"
          required
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label>Category</Label>
          <Select
            value={categoryId}
            onValueChange={(value) => setCategoryId(value ?? "")}
          >
            <SelectTrigger className="w-full">
              <SelectValue>
                {(value) =>
                  categories.find((category) => String(category.id) === value)?.name ??
                  "Select category"
                }
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              {categories.map((category) => (
                <SelectItem
                  key={category.id}
                  value={String(category.id)}
                  label={category.name}
                >
                  <span
                    className="size-2 rounded-full"
                    style={{ backgroundColor: category.color }}
                  />
                  {category.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="quick-date">Date</Label>
          <Input
            id="quick-date"
            type="date"
            value={spentAt}
            onChange={(event) => setSpentAt(event.target.value)}
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label>Payment method</Label>
        <div className="flex flex-wrap gap-1.5">
          {PAYMENT_METHODS.map((method) => {
            const Icon = paymentIcons[method];
            const selected = paymentMethod === method;
            return (
              <Button
                key={method}
                type="button"
                size="sm"
                variant={selected ? "default" : "outline"}
                onClick={() => setPaymentMethod(method)}
                className={cn(selected && "shadow-sm")}
              >
                <Icon />
                {method}
              </Button>
            );
          })}
        </div>
      </div>

      <div className="rounded-lg border bg-muted/40 p-3">
        <button
          type="button"
          onClick={() => {
            setAttachEvent((current) => !current);
            if (!attachEvent && activeEvents[0] && !eventId) {
              setEventId(String(activeEvents[0].id));
            }
          }}
          className="flex w-full items-center justify-between text-sm font-medium"
        >
          <span className="flex items-center gap-2">
            <PartyPopper className="size-4" />
            Attach to an event
          </span>
          <span
            className={cn(
              "relative h-5 w-9 rounded-full transition-colors",
              attachEvent ? "bg-primary" : "bg-muted-foreground/30",
            )}
          >
            <span
              className={cn(
                "absolute top-0.5 left-0.5 size-4 rounded-full bg-background transition-transform",
                attachEvent && "translate-x-4",
              )}
            />
          </span>
        </button>

        {attachEvent && (
          <div className="mt-3 space-y-1.5">
            <Label>Event</Label>
            <Select
              value={eventId}
              onValueChange={(value) => setEventId(value ?? "")}
            >
              <SelectTrigger className="w-full">
                <SelectValue>
                  {(value) =>
                    activeEvents.find((event) => String(event.id) === value)?.name ??
                    "Choose an event"
                  }
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {activeEvents.map((event) => (
                  <SelectItem
                    key={event.id}
                    value={String(event.id)}
                    label={event.name}
                  >
                    {event.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {activeEvents.length === 0 && (
              <p className="text-xs text-amber-600">
                No active events — create one first.
              </p>
            )}
          </div>
        )}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="quick-note">Note (optional)</Label>
        <Textarea
          id="quick-note"
          value={note}
          onChange={(event) => setNote(event.target.value)}
          placeholder="Add a quick reminder…"
        />
      </div>

      <Button type="submit" size="lg" disabled={!valid || isMutating} className="w-full">
        {isMutating ? "Saving…" : "Save expense"}
        <span className="ml-auto text-xs font-normal opacity-70">
          {formatCurrency(amountNumber)}
        </span>
      </Button>
    </form>
  );
}

function QuickAddContent({ mobile }: { mobile: boolean }) {
  const closeQuickAdd = useExpenseStore((state) => state.closeQuickAdd);
  const setActiveTab = useExpenseStore((state) => state.setActiveTab);

  const header = (
    <>
      {mobile ? (
        <DrawerHeader className="border-b px-5 pt-5 pb-4 text-left">
          <DrawerTitle className="flex items-center gap-2 text-lg">
            <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Plus className="size-4" />
            </span>
            Quick add expense
          </DrawerTitle>
          <DrawerDescription>
            Log it in seconds — amount first, everything else optional.
          </DrawerDescription>
        </DrawerHeader>
      ) : (
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-lg">
            <Wallet className="size-5" />
            Quick add expense
          </DialogTitle>
          <DialogDescription>
            Log a daily or event expense without leaving your current view.
          </DialogDescription>
        </DialogHeader>
      )}
    </>
  );

  if (mobile) {
    return (
      <DrawerContent className="max-h-[92dvh] px-5 pb-6">
        {header}
        <div className="overflow-y-auto py-4">
          <ExpenseForm />
        </div>
        <DrawerFooter className="px-0 pb-0">
          <Button variant="ghost" onClick={closeQuickAdd}>
            Cancel
          </Button>
          <Button
            variant="link"
            onClick={() => {
              setActiveTab("daily");
              closeQuickAdd();
            }}
            className="gap-1 text-xs"
          >
            <CalendarDays className="size-3" />
            Manage all expenses
          </Button>
        </DrawerFooter>
      </DrawerContent>
    );
  }

  return (
    <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-md">
      {header}
      <ExpenseForm />
    </DialogContent>
  );
}

export function QuickAdd() {
  const isMobile = useIsMobile();
  const quickAddOpen = useExpenseStore((state) => state.quickAddOpen);
  const closeQuickAdd = useExpenseStore((state) => state.closeQuickAdd);

  if (isMobile) {
    return (
      <Drawer open={quickAddOpen} onOpenChange={(open) => !open && closeQuickAdd()}>
        <QuickAddContent mobile />
      </Drawer>
    );
  }

  return (
    <Dialog open={quickAddOpen} onOpenChange={(open) => !open && closeQuickAdd()}>
      <QuickAddContent mobile={false} />
    </Dialog>
  );
}
