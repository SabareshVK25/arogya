import type { LucideIcon } from "lucide-react";

import { Card, CardContent } from "../ui/card";

export function StatCard({
  label,
  value,
  icon: Icon,
  tone = "teal",
}: {
  label: string;
  value: string | number;
  icon: LucideIcon;
  tone?: "teal" | "blue" | "orange" | "rose";
}) {
  const colors = {
    teal: "bg-teal-50 text-teal-700 ring-teal-100",
    blue: "bg-blue-50 text-blue-700 ring-blue-100",
    orange: "bg-amber-50 text-amber-700 ring-amber-100",
    rose: "bg-rose-50 text-rose-700 ring-rose-100",
  };
  return (
    <Card className="lift-card overflow-hidden">
      <CardContent className="flex items-center gap-4 p-5">
        <div className={`rounded-2xl p-3 ring-1 ${colors[tone]}`}>
          <Icon className="h-5 w-5" />
        </div>
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-muted-foreground">{label}</p>
          <p className="mt-1 text-3xl font-bold leading-none tracking-tight">{value}</p>
        </div>
      </CardContent>
    </Card>
  );
}
