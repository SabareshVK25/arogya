import { Loader2 } from "lucide-react";

export function LoadingState({ label = "Loading" }: { label?: string }) {
  return (
    <div className="flex min-h-40 items-center justify-center gap-3 rounded-lg border border-white/70 bg-white/60 text-sm text-muted-foreground shadow-sm">
      <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-teal-50 text-primary">
        <Loader2 className="h-4 w-4 animate-spin" />
      </span>
      <span>{label}</span>
    </div>
  );
}
