import { ExternalLink, ShieldCheck } from "lucide-react";
import { FormEvent, useState } from "react";

import { EmptyState } from "../components/common/EmptyState";
import { LoadingState } from "../components/common/LoadingState";
import { PageHeader } from "../components/common/PageHeader";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Textarea } from "../components/ui/textarea";
import { useAuth } from "../context/AuthContext";
import { useResource } from "../hooks/useResource";
import { api } from "../lib/api";
import type { HealthScheme } from "../types";

export function SchemesPage() {
  const { role } = useAuth();
  const schemes = useResource<HealthScheme[]>("/schemes", false);
  const [message, setMessage] = useState<string | null>(null);

  const enroll = async (schemeId: number) => {
    await api.post("/schemes/enrollments", { scheme_id: schemeId });
    setMessage("Enrollment submitted for review.");
  };

  const createScheme = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const payload = Object.fromEntries(new FormData(event.currentTarget).entries());
    await api.post("/schemes", payload);
    event.currentTarget.reset();
    await schemes.reload();
  };

  return (
    <div>
      <PageHeader title="Government Health Schemes" description="Browse and apply for state health benefits." />
      {message ? <p className="mb-4 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700">{message}</p> : null}
      <div className="grid gap-5 xl:grid-cols-[1fr_420px]">
        <div className="space-y-3">
          {schemes.loading ? <LoadingState label="Loading schemes" /> : null}
          {schemes.data?.length ? (
            schemes.data.map((scheme) => (
              <Card key={scheme.id}>
                <CardContent className="p-5">
                  <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <ShieldCheck className="h-5 w-5 text-primary" />
                        <h3 className="font-semibold">{scheme.name}</h3>
                      </div>
                      <p className="mt-2 text-sm text-muted-foreground">{scheme.description}</p>
                      <p className="mt-3 text-sm">
                        <span className="font-medium">Eligibility:</span> {scheme.eligibility}
                      </p>
                      <p className="mt-1 text-sm">
                        <span className="font-medium">Benefits:</span> {scheme.benefits}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {scheme.application_url ? (
                        <Button variant="outline" asChild>
                          <a href={scheme.application_url} target="_blank" rel="noreferrer">
                            <ExternalLink className="h-4 w-4" />
                            Open
                          </a>
                        </Button>
                      ) : null}
                      {role === "patient" ? (
                        <Button onClick={() => enroll(scheme.id)}>Enroll</Button>
                      ) : null}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))
          ) : (
            <EmptyState title="No schemes found" text="Active schemes will appear here." />
          )}
        </div>

        {role === "admin" ? (
          <Card>
            <CardHeader>
              <CardTitle>Add scheme</CardTitle>
            </CardHeader>
            <CardContent>
              <form className="space-y-3" onSubmit={createScheme}>
                <div className="space-y-2">
                  <Label>Name</Label>
                  <Input name="name" required />
                </div>
                <div className="space-y-2">
                  <Label>Description</Label>
                  <Textarea name="description" required />
                </div>
                <div className="space-y-2">
                  <Label>Eligibility</Label>
                  <Textarea name="eligibility" required />
                </div>
                <div className="space-y-2">
                  <Label>Benefits</Label>
                  <Textarea name="benefits" required />
                </div>
                <div className="space-y-2">
                  <Label>Application URL</Label>
                  <Input name="application_url" />
                </div>
                <Button className="w-full" type="submit">Create scheme</Button>
              </form>
            </CardContent>
          </Card>
        ) : null}
      </div>
    </div>
  );
}
