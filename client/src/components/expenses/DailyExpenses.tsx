import { useMemo } from "react";
import { Download, Receipt, RotateCcw, Search, Trash2 } from "lucide-react";

import {
  CategoryBadge,
  EmptyState,
  PaymentBadge,
} from "@/components/common/widgets";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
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
import { formatCurrency, formatDateTime } from "@/lib/format";
import { useExpenseStore } from "@/store/useExpenseStore";
import type { Expense, ExpenseTypeFilter } from "@/types";

const ALL = "__all__";

function exportCsv(expenses: Expense[]) {
  const escape = (value: string | number | null) => {
    const text = value == null ? "" : String(value);
    return `"${text.replace(/"/g, '""')}"`;
  };
  const header = [
    "Date",
    "Title",
    "Amount (INR)",
    "Category",
    "Payment Method",
    "Event",
    "Note",
  ];
  const rows = expenses.map((expense) => [
    new Date(expense.spentAt).toLocaleString("en-IN"),
    expense.title,
    expense.amount.toFixed(2),
    expense.categoryName,
    expense.paymentMethod,
    expense.eventName ?? "Daily",
    expense.note ?? "",
  ]);
  const csv = [header, ...rows]
    .map((row) => row.map(escape).join(","))
    .join("\r\n");

  const url = URL.createObjectURL(new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `expenses-${new Date().toISOString().slice(0, 10)}.csv`;
  anchor.click();
  URL.revokeObjectURL(url);
}

export function DailyExpenses() {
  const expenses = useExpenseStore((state) => state.expenses);
  const categories = useExpenseStore((state) => state.categories);
  const events = useExpenseStore((state) => state.events);
  const filters = useExpenseStore((state) => state.filters);
  const setFilter = useExpenseStore((state) => state.setFilter);
  const resetFilters = useExpenseStore((state) => state.resetFilters);
  const deleteExpense = useExpenseStore((state) => state.deleteExpense);
  const isLoading = useExpenseStore((state) => state.isLoading);

  const total = useMemo(
    () => expenses.reduce((sum, expense) => sum + expense.amount, 0),
    [expenses],
  );

  const hasFilters =
    filters.type !== "all" ||
    filters.categoryId != null ||
    filters.eventId != null ||
    filters.startDate !== "" ||
    filters.endDate !== "" ||
    filters.search !== "";

  return (
    <div className="space-y-5">
      <Card>
        <CardHeader className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <CardTitle>All expenses</CardTitle>
            <p className="mt-1 text-xs text-muted-foreground">
              {expenses.length} entries · {formatCurrency(total)} total
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => exportCsv(expenses)}
            disabled={expenses.length === 0}
          >
            <Download />
            Export CSV
          </Button>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap items-end gap-2">
            <div className="relative min-w-48 flex-1">
              <Search className="absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={filters.search}
                onChange={(event) => void setFilter("search", event.target.value)}
                placeholder="Search title or note…"
                className="pl-8"
              />
            </div>

            <Select
              value={filters.type}
              onValueChange={(value) =>
                void setFilter("type", value as ExpenseTypeFilter)
              }
            >
              <SelectTrigger className="w-32">
                <SelectValue>
                  {(value) =>
                    value === "all"
                      ? "All types"
                      : value === "daily"
                        ? "Daily only"
                        : "Event only"
                  }
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all" label="All types">All types</SelectItem>
                <SelectItem value="daily" label="Daily only">Daily only</SelectItem>
                <SelectItem value="event" label="Event only">Event only</SelectItem>
              </SelectContent>
            </Select>

            <Select
              value={filters.categoryId ? String(filters.categoryId) : ALL}
              onValueChange={(value) =>
                void setFilter("categoryId", value === ALL ? null : Number(value))
              }
            >
              <SelectTrigger className="w-36">
                <SelectValue>
                  {(value) =>
                    value === ALL || !value
                      ? "All categories"
                      : (categories.find((category) => String(category.id) === value)?.name ??
                        "All categories")
                  }
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL} label="All categories">All categories</SelectItem>
                {categories.map((category) => (
                  <SelectItem
                    key={category.id}
                    value={String(category.id)}
                    label={category.name}
                  >
                    {category.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select
              value={filters.eventId ? String(filters.eventId) : ALL}
              onValueChange={(value) =>
                void setFilter("eventId", value === ALL ? null : Number(value))
              }
            >
              <SelectTrigger className="w-36">
                <SelectValue>
                  {(value) =>
                    value === ALL || !value
                      ? "All events"
                      : (events.find((event) => String(event.id) === value)?.name ??
                        "All events")
                  }
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL} label="All events">All events</SelectItem>
                {events.map((event) => (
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

            <Input
              type="date"
              value={filters.startDate}
              onChange={(event) => void setFilter("startDate", event.target.value)}
              className="w-36"
              aria-label="Start date"
            />
            <Input
              type="date"
              value={filters.endDate}
              onChange={(event) => void setFilter("endDate", event.target.value)}
              className="w-36"
              aria-label="End date"
            />

            {hasFilters && (
              <Button
                variant="ghost"
                size="icon"
                onClick={() => void resetFilters()}
                aria-label="Reset filters"
              >
                <RotateCcw />
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="px-0">
          {expenses.length === 0 && !isLoading ? (
            <div className="p-5">
              <EmptyState
                icon={Receipt}
                title="No expenses found"
                description="Try adjusting the filters, or log a new expense."
              />
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="pl-5">Date</TableHead>
                  <TableHead>Title</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead className="hidden md:table-cell">Payment</TableHead>
                  <TableHead className="hidden lg:table-cell">Event</TableHead>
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
                    <TableCell>
                      <CategoryBadge
                        name={expense.categoryName}
                        color={expense.categoryColor}
                        icon={expense.categoryIcon}
                      />
                    </TableCell>
                    <TableCell className="hidden md:table-cell">
                      <PaymentBadge method={expense.paymentMethod} />
                    </TableCell>
                    <TableCell className="hidden lg:table-cell text-xs text-muted-foreground">
                      {expense.eventName ?? "—"}
                    </TableCell>
                    <TableCell className="text-right font-semibold tabular-nums">
                      {formatCurrency(expense.amount)}
                    </TableCell>
                    <TableCell className="pr-5 text-right">
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        onClick={() => void deleteExpense(expense.id)}
                        aria-label={`Delete ${expense.title}`}
                        className="text-muted-foreground hover:text-destructive"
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
    </div>
  );
}
