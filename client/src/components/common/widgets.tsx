import type { ReactNode } from "react";
import {
  AlertCircle,
  ArrowDownRight,
  ArrowUpRight,
  type LucideIcon,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { getCategoryIcon, paymentIcons } from "@/lib/icons";
import { cn } from "@/lib/utils";
import type { PaymentMethod } from "@/types";

export function CategoryBadge({
  name,
  color,
  icon,
}: {
  name: string;
  color: string;
  icon: string;
}) {
  const Icon = getCategoryIcon(icon);
  return (
    <Badge
      variant="outline"
      className="gap-1.5 font-normal"
      style={{
        color,
        borderColor: `${color}55`,
        backgroundColor: `${color}14`,
      }}
    >
      <Icon className="size-3" />
      {name}
    </Badge>
  );
}

export function CategoryAvatar({
  color,
  icon,
  className,
}: {
  color: string;
  icon: string;
  className?: string;
}) {
  const Icon = getCategoryIcon(icon);
  return (
    <span
      className={cn(
        "flex size-9 shrink-0 items-center justify-center rounded-lg ring-1 ring-black/5",
        className,
      )}
      style={{ backgroundColor: `${color}24`, color }}
    >
      <Icon className="size-4" />
    </span>
  );
}

const paymentTones: Record<PaymentMethod, string> = {
  UPI: "border-sky-200 bg-sky-100 text-sky-700 dark:border-sky-800 dark:bg-sky-950/50 dark:text-sky-300",
  Cash:
    "border-emerald-200 bg-emerald-100 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300",
  Card: "border-violet-200 bg-violet-100 text-violet-700 dark:border-violet-800 dark:bg-violet-950/50 dark:text-violet-300",
  NetBanking:
    "border-amber-200 bg-amber-100 text-amber-700 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-300",
};

export function PaymentBadge({ method }: { method: PaymentMethod }) {
  const Icon = paymentIcons[method];
  return (
    <Badge variant="outline" className={cn("gap-1 font-normal", paymentTones[method])}>
      <Icon className="size-3" />
      {method}
    </Badge>
  );
}

export function BudgetProgress({
  value,
  className,
  showLabel = false,
}: {
  value: number;
  className?: string;
  showLabel?: boolean;
}) {
  const clamped = Math.max(0, Math.min(value, 100));
  const tone =
    value > 100
      ? "[&_[data-slot=progress-indicator]]:bg-red-500"
      : value >= 80
        ? "[&_[data-slot=progress-indicator]]:bg-amber-500"
        : "[&_[data-slot=progress-indicator]]:bg-linear-to-r [&_[data-slot=progress-indicator]]:from-sky-500 [&_[data-slot=progress-indicator]]:to-cyan-400";

  return (
    <Progress
      value={clamped}
      className={cn(
        "w-full [&_[data-slot=progress-track]]:bg-sky-100 dark:[&_[data-slot=progress-track]]:bg-slate-700",
        tone,
        className,
      )}
      aria-label={`${Math.round(value)}% of budget used`}
    >
      {showLabel && (
        <span className="w-full text-right text-xs font-semibold tabular-nums text-sky-600 dark:text-sky-300">
          {Math.round(value)}%
        </span>
      )}
    </Progress>
  );
}

const kpiTones = {
  default: {
    card: "from-sky-50 via-white to-white ring-sky-200/70 dark:from-sky-950/40 dark:via-card dark:to-card dark:ring-sky-900/50",
    strip: "from-sky-400 via-cyan-300 to-sky-200",
    icon: "bg-sky-100 text-sky-600 dark:bg-sky-500/20 dark:text-sky-300",
    value: "text-sky-700 dark:text-sky-300",
  },
  success: {
    card: "from-emerald-50 via-white to-white ring-emerald-200/70 dark:from-emerald-950/40 dark:via-card dark:to-card dark:ring-emerald-900/50",
    strip: "from-emerald-400 via-teal-300 to-cyan-300",
    icon: "bg-emerald-100 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-300",
    value: "text-emerald-700 dark:text-emerald-300",
  },
  warning: {
    card: "from-amber-50 via-white to-white ring-amber-200/70 dark:from-amber-950/40 dark:via-card dark:to-card dark:ring-amber-900/50",
    strip: "from-amber-400 via-orange-300 to-yellow-300",
    icon: "bg-amber-100 text-amber-600 dark:bg-amber-500/20 dark:text-amber-300",
    value: "text-amber-700 dark:text-amber-300",
  },
} as const;

export function KpiCard({
  title,
  value,
  subtitle,
  icon: Icon,
  tone = "default",
}: {
  title: string;
  value: string;
  subtitle?: string;
  icon: LucideIcon;
  tone?: "default" | "success" | "warning";
}) {
  const colors = kpiTones[tone];

  return (
    <Card className={cn("gap-3 bg-linear-to-br shadow-sm", colors.card)}>
      <div className={cn("h-1 w-full rounded-t-xl bg-linear-to-r", colors.strip)} />
      <CardContent className="flex items-start justify-between gap-3 pt-1">
        <div className="min-w-0">
          <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
            {title}
          </p>
          <p className={cn("mt-1.5 truncate text-2xl font-bold tabular-nums tracking-tight", colors.value)}>
            {value}
          </p>
          {subtitle && (
            <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
              {tone === "success" ? (
                <ArrowUpRight className="size-3" />
              ) : tone === "warning" ? (
                <ArrowDownRight className="size-3" />
              ) : null}
              {subtitle}
            </p>
          )}
        </div>
        <span
          className={cn(
            "flex size-10 shrink-0 items-center justify-center rounded-xl ring-1 ring-black/5",
            colors.icon,
          )}
        >
          <Icon className="size-5" />
        </span>
      </CardContent>
    </Card>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-sky-200 bg-sky-50/40 px-6 py-12 text-center dark:border-slate-700 dark:bg-slate-800/30">
      <span className="flex size-12 items-center justify-center rounded-full bg-sky-100 text-sky-600 dark:bg-sky-500/20 dark:text-sky-300">
        <Icon className="size-5" />
      </span>
      <div>
        <p className="font-medium">{title}</p>
        <p className="mt-1 max-w-sm text-sm text-muted-foreground">
          {description}
        </p>
      </div>
      {action}
    </div>
  );
}

export function ErrorBanner({
  message,
  onDismiss,
}: {
  message: string;
  onDismiss: () => void;
}) {
  return (
    <div className="flex items-center gap-3 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
      <AlertCircle className="size-4 shrink-0" />
      <span className="flex-1">{message}</span>
      <Button variant="ghost" size="xs" onClick={onDismiss}>
        Dismiss
      </Button>
    </div>
  );
}
