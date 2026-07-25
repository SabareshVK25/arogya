import { BarChart3 } from "lucide-react";

import { LoadingState } from "../components/common/LoadingState";
import { PageHeader } from "../components/common/PageHeader";
import { StatCard } from "../components/common/StatCard";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { useResource } from "../hooks/useResource";
import type { AnalyticsPayload } from "../types";

function flattenAnalytics(data: AnalyticsPayload | null) {
  if (!data) return [];
  return Object.entries(data).flatMap(([key, value]) => {
    if (typeof value === "number" || typeof value === "string") {
      return [{ label: key.replaceAll("_", " "), value }];
    }
    if (value && typeof value === "object") {
      return Object.entries(value as Record<string, unknown>).map(([childKey, childValue]) => ({
        label: `${key.replaceAll("_", " ")} · ${childKey.replaceAll("_", " ")}`,
        value: typeof childValue === "number" || typeof childValue === "string" ? childValue : JSON.stringify(childValue),
      }));
    }
    return [];
  });
}

export function AnalyticsPage() {
  const { data, loading, error } = useResource<AnalyticsPayload>("/analytics");
  const entries = flattenAnalytics(data);

  return (
    <div>
      <PageHeader title="Analytics" description="Operational and care metrics scoped to your role." />
      {loading ? <LoadingState label="Loading analytics" /> : null}
      {error ? <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p> : null}
      <div className="grid gap-4 md:grid-cols-3">
        {entries.slice(0, 6).map((entry) => (
          <StatCard key={entry.label} label={entry.label} value={String(entry.value)} icon={BarChart3} />
        ))}
      </div>
      <Card className="mt-5">
        <CardHeader>
          <CardTitle>Complete metrics</CardTitle>
        </CardHeader>
        <CardContent>
          <pre className="max-h-[520px] overflow-auto rounded-lg bg-slate-950 p-4 text-sm text-slate-50">
            {JSON.stringify(data, null, 2)}
          </pre>
        </CardContent>
      </Card>
    </div>
  );
}
