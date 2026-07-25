import * as React from "react";

import { cn } from "../../lib/utils";

const toneMap = {
  default: "bg-primary/10 text-primary ring-primary/15",
  success: "bg-emerald-100 text-emerald-700 ring-emerald-200",
  warning: "bg-amber-100 text-amber-800 ring-amber-200",
  danger: "bg-red-100 text-red-700 ring-red-200",
  neutral: "bg-muted text-muted-foreground ring-slate-200",
};

export function Badge({
  className,
  tone = "default",
  ...props
}: React.HTMLAttributes<HTMLSpanElement> & { tone?: keyof typeof toneMap }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ring-1",
        toneMap[tone],
        className,
      )}
      {...props}
    />
  );
}
