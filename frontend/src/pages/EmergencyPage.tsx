import { Ambulance, Siren } from "lucide-react";
import { FormEvent, useState } from "react";

import { EmptyState } from "../components/common/EmptyState";
import { LoadingState } from "../components/common/LoadingState";
import { PageHeader } from "../components/common/PageHeader";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Select } from "../components/ui/select";
import { Textarea } from "../components/ui/textarea";
import { useAuth } from "../context/AuthContext";
import { useResource } from "../hooks/useResource";
import { api } from "../lib/api";
import type { EmergencyRequest } from "../types";

export function EmergencyPage() {
  const { role } = useAuth();
  const requests = useResource<EmergencyRequest[]>("/emergency");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const payload = Object.fromEntries(new FormData(event.currentTarget).entries());
    setSubmitting(true);
    try {
      await api.post<EmergencyRequest>("/emergency", payload);
      event.currentTarget.reset();
      await requests.reload();
    } finally {
      setSubmitting(false);
    }
  };

  const updateStatus = async (id: number, status: string) => {
    await api.patch(`/emergency/${id}`, { status, ambulance_dispatched: status === "dispatched" });
    await requests.reload();
  };

  return (
    <div>
      <PageHeader title="Emergency Services" description="Create and coordinate urgent care requests." />
      <div className="grid gap-5 xl:grid-cols-[420px_1fr]">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Siren className="h-5 w-5 text-red-600" />
              Request support
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form className="space-y-3" onSubmit={handleSubmit}>
              <div className="space-y-2">
                <Label>Name</Label>
                <Input name="name" />
              </div>
              <div className="space-y-2">
                <Label>Phone</Label>
                <Input name="phone" />
              </div>
              <div className="space-y-2">
                <Label>Location</Label>
                <Input name="location" required />
              </div>
              <div className="space-y-2">
                <Label>Emergency type</Label>
                <Input name="emergency_type" required />
              </div>
              <div className="space-y-2">
                <Label>Severity</Label>
                <Select name="severity" defaultValue="high">
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="critical">Critical</option>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Notes</Label>
                <Textarea name="notes" />
              </div>
              <Button className="w-full" disabled={submitting} type="submit">
                <Ambulance className="h-4 w-4" />
                Submit request
              </Button>
            </form>
          </CardContent>
        </Card>

        <div className="space-y-3">
          {requests.loading ? <LoadingState label="Loading emergency requests" /> : null}
          {requests.data?.length ? (
            requests.data.map((item) => (
              <Card key={item.id}>
                <CardContent className="flex flex-col gap-3 p-4 lg:flex-row lg:items-center lg:justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-medium">{item.emergency_type}</p>
                      <Badge tone={item.severity === "critical" ? "danger" : "warning"}>{item.severity}</Badge>
                      <Badge tone="neutral">{item.status}</Badge>
                    </div>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {item.name} · {item.phone} · {item.location}
                    </p>
                  </div>
                  {role === "admin" || role === "hospital" ? (
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm" onClick={() => updateStatus(item.id, "dispatched")}>
                        Dispatch
                      </Button>
                      <Button variant="outline" size="sm" onClick={() => updateStatus(item.id, "resolved")}>
                        Resolve
                      </Button>
                    </div>
                  ) : null}
                </CardContent>
              </Card>
            ))
          ) : (
            <EmptyState title="No emergency requests" text="Urgent care requests will appear here." />
          )}
        </div>
      </div>
    </div>
  );
}
