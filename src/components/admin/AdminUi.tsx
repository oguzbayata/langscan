import { cn } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { TrendingUp, TrendingDown } from "lucide-react";

type StatCardProps = {
  title: string;
  value: string;
  subtitle?: string;
  change?: number;
  icon: React.ReactNode;
  accent?: "teal" | "sky" | "violet" | "amber" | "rose";
};

const accentStyles = {
  teal: "from-teal-500/10 to-teal-500/5 border-teal-200/50",
  sky: "from-sky-500/10 to-sky-500/5 border-sky-200/50",
  violet: "from-violet-500/10 to-violet-500/5 border-violet-200/50",
  amber: "from-amber-500/10 to-amber-500/5 border-amber-200/50",
  rose: "from-rose-500/10 to-rose-500/5 border-rose-200/50",
};

const iconStyles = {
  teal: "bg-teal-500/15 text-teal-600",
  sky: "bg-sky-500/15 text-sky-600",
  violet: "bg-violet-500/15 text-violet-600",
  amber: "bg-amber-500/15 text-amber-600",
  rose: "bg-rose-500/15 text-rose-600",
};

export function StatCard({
  title,
  value,
  subtitle,
  change,
  icon,
  accent = "teal",
}: StatCardProps) {
  const isPositive = change !== undefined && change >= 0;

  return (
    <Card className={cn("bg-gradient-to-br border shadow-sm", accentStyles[accent])}>
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
        <div className={cn("flex h-9 w-9 items-center justify-center rounded-lg", iconStyles[accent])}>
          {icon}
        </div>
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold tracking-tight">{value}</div>
        <div className="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
          {change !== undefined && (
            <span
              className={cn(
                "inline-flex items-center gap-0.5 font-medium",
                isPositive ? "text-emerald-600" : "text-rose-600",
              )}
            >
              {isPositive ? (
                <TrendingUp className="h-3 w-3" />
              ) : (
                <TrendingDown className="h-3 w-3" />
              )}
              {isPositive ? "+" : ""}
              {change}%
            </span>
          )}
          {subtitle && <span>{subtitle}</span>}
        </div>
      </CardContent>
    </Card>
  );
}

export function PageHeader({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
        {description && <p className="text-sm text-muted-foreground mt-1">{description}</p>}
      </div>
      {action}
    </div>
  );
}

export function EmptyState({
  title,
  description,
}: {
  title: string;
  description?: string;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-lg border border-dashed bg-muted/30 px-6 py-16 text-center">
      <p className="text-sm font-medium text-muted-foreground">{title}</p>
      {description && <p className="mt-1 max-w-sm text-xs text-muted-foreground/80">{description}</p>}
    </div>
  );
}
