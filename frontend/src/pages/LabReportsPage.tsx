import { FlaskConical } from "lucide-react";
import { FormEvent } from "react";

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
import type { LabReport } from "../types";

export function LabReportsPage() {
  const { role } = useAuth();
  const reports = useResource<LabReport[]>("/lab-reports");
  const canWrite = role === "admin" || role === "doctor" || role === "hospital";

  const createReport = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const payload = Object.fromEntries(new FormData(event.currentTarget).entries());
    await api.post("/lab-reports", payload);
    event.currentTarget.reset();
    await reports.reload();
  };

  return (
    <div>
      <PageHeader title="Lab Reports" description="Diagnostics orders, results, and report references." />
      <div className="grid gap-5 xl:grid-cols-[420px_1fr]">
        {canWrite ? (
          <Card>
            <CardHeader>
              <CardTitle>Create lab report</CardTitle>
            </CardHeader>
            <CardContent>
              <form className="space-y-3" onSubmit={createReport}>
                <div className="space-y-2">
                  <Label>Patient ID</Label>
                  <Input name="patient_id" required />
                </div>
                <div className="space-y-2">
                  <Label>Test name</Label>
                  <Input name="test_name" required />
                </div>
                <div className="space-y-2">
                  <Label>Status</Label>
                  <Select name="status" defaultValue="ordered">
                    <option value="ordered">Ordered</option>
                    <option value="collected">Collected</option>
                    <option value="reported">Reported</option>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Result summary</Label>
                  <Textarea name="result_summary" />
                </div>
                <div className="space-y-2">
                  <Label>Report URL</Label>
                  <Input name="report_url" />
                </div>
                <Button className="w-full" type="submit">Save report</Button>
              </form>
            </CardContent>
          </Card>
        ) : null}

        <div className={canWrite ? "space-y-3" : "space-y-3 xl:col-span-2"}>
          {reports.loading ? <LoadingState label="Loading lab reports" /> : null}
          {reports.data?.length ? (
            reports.data.map((report) => (
              <Card key={report.id}>
                <CardContent className="p-5">
                  <div className="flex flex-wrap items-center gap-2">
                    <FlaskConical className="h-5 w-5 text-primary" />
                    <p className="font-semibold">{report.test_name}</p>
                    <Badge tone={report.status === "reported" ? "success" : "warning"}>{report.status}</Badge>
                  </div>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {report.patient_name} · {report.doctor_name ?? "Diagnostics team"}
                  </p>
                  {report.result_summary ? <p className="mt-3 text-sm leading-6">{report.result_summary}</p> : null}
                  {report.report_url ? (
                    <a className="mt-3 inline-block text-sm font-medium text-primary" href={report.report_url}>
                      Open report
                    </a>
                  ) : null}
                </CardContent>
              </Card>
            ))
          ) : (
            <EmptyState title="No lab reports" text="Diagnostic reports will appear here." />
          )}
        </div>
      </div>
    </div>
  );
}
