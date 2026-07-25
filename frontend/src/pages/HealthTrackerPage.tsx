import { Activity, Plus } from "lucide-react";
import { FormEvent, useEffect, useMemo, useState } from "react";

import { EmptyState } from "../components/common/EmptyState";
import { PageHeader } from "../components/common/PageHeader";
import { StatCard } from "../components/common/StatCard";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Select } from "../components/ui/select";
import { Textarea } from "../components/ui/textarea";
import { useAuth } from "../context/AuthContext";
import { api } from "../lib/api";
import { formatDateTime } from "../lib/utils";
import type { HealthMetric } from "../types";

export function HealthTrackerPage() {
  const { user, role } = useAuth();
  const defaultPatientId = user?.patient_profile?.id ? String(user.patient_profile.id) : "";
  const [patientId, setPatientId] = useState(defaultPatientId);
  const [metrics, setMetrics] = useState<HealthMetric[]>([]);
  const [error, setError] = useState<string | null>(null);

  const loadMetrics = async () => {
    setError(null);
    try {
      const query = patientId ? `?patient_id=${patientId}` : "";
      setMetrics(await api.get<HealthMetric[]>(`/tracker/metrics${query}`));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load metrics");
    }
  };

  useEffect(() => {
    void loadMetrics();
  }, []);

  const latest = useMemo(() => {
    const result = new Map<string, HealthMetric>();
    metrics.forEach((metric) => {
      if (!result.has(metric.metric_type)) result.set(metric.metric_type, metric);
    });
    return Array.from(result.values());
  }, [metrics]);

  const addMetric = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const payload = Object.fromEntries(new FormData(event.currentTarget).entries());
    await api.post("/tracker/metrics", { ...payload, patient_id: patientId || undefined });
    event.currentTarget.reset();
    await loadMetrics();
  };

  return (
    <div>
      <PageHeader title="Health Tracker" description="Record vitals and monitor care trends." />
      {role !== "patient" ? (
        <Card className="mb-5">
          <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-end">
            <div className="space-y-2">
              <Label>Patient ID</Label>
              <Input value={patientId} onChange={(event) => setPatientId(event.target.value)} />
            </div>
            <Button type="button" onClick={loadMetrics}>Load metrics</Button>
          </CardContent>
        </Card>
      ) : null}
      {error ? <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p> : null}
      <div className="grid gap-4 md:grid-cols-3">
        {latest.slice(0, 3).map((metric) => (
          <StatCard
            key={metric.metric_type}
            label={metric.metric_type.replaceAll("_", " ")}
            value={`${metric.value} ${metric.unit}`}
            icon={Activity}
          />
        ))}
      </div>
      <div className="mt-5 grid gap-5 xl:grid-cols-[420px_1fr]">
        <Card>
          <CardHeader>
            <CardTitle>Add metric</CardTitle>
          </CardHeader>
          <CardContent>
            <form className="space-y-3" onSubmit={addMetric}>
              <div className="space-y-2">
                <Label>Metric</Label>
                <Select name="metric_type" defaultValue="blood_pressure_systolic">
                  <option value="blood_pressure_systolic">Blood pressure systolic</option>
                  <option value="blood_pressure_diastolic">Blood pressure diastolic</option>
                  <option value="blood_glucose">Blood glucose</option>
                  <option value="heart_rate">Heart rate</option>
                  <option value="weight">Weight</option>
                  <option value="temperature">Temperature</option>
                </Select>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label>Value</Label>
                  <Input name="value" type="number" step="0.1" required />
                </div>
                <div className="space-y-2">
                  <Label>Unit</Label>
                  <Input name="unit" required />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Notes</Label>
                <Textarea name="notes" />
              </div>
              <Button className="w-full" type="submit">
                <Plus className="h-4 w-4" />
                Save metric
              </Button>
            </form>
          </CardContent>
        </Card>
        <div className="space-y-3">
          {metrics.length ? (
            metrics.map((metric) => (
              <Card key={metric.id}>
                <CardContent className="flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="font-medium">{metric.metric_type.replaceAll("_", " ")}</p>
                    <p className="text-sm text-muted-foreground">{formatDateTime(metric.measured_at)}</p>
                  </div>
                  <p className="text-lg font-semibold">
                    {metric.value} {metric.unit}
                  </p>
                </CardContent>
              </Card>
            ))
          ) : (
            <EmptyState title="No tracker entries" text="Record vitals to build the patient timeline." />
          )}
        </div>
      </div>
    </div>
  );
}
