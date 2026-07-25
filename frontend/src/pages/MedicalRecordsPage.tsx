import { FileHeart, Plus } from "lucide-react";
import { FormEvent } from "react";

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
import { formatDateTime } from "../lib/utils";
import type { MedicalRecord } from "../types";

export function MedicalRecordsPage() {
  const { role } = useAuth();
  const records = useResource<MedicalRecord[]>("/medical-records");
  const canWrite = role === "admin" || role === "doctor" || role === "hospital";

  const createRecord = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const payload = Object.fromEntries(new FormData(event.currentTarget).entries());
    await api.post("/medical-records", payload);
    event.currentTarget.reset();
    await records.reload();
  };

  return (
    <div>
      <PageHeader title="Medical Records" description="Clinical diagnoses, treatment plans, allergies, and vitals." />
      <div className="grid gap-5 xl:grid-cols-[420px_1fr]">
        {canWrite ? (
          <Card>
            <CardHeader>
              <CardTitle>Create record</CardTitle>
            </CardHeader>
            <CardContent>
              <form className="space-y-3" onSubmit={createRecord}>
                <div className="space-y-2">
                  <Label>Patient ID</Label>
                  <Input name="patient_id" required />
                </div>
                <div className="space-y-2">
                  <Label>Title</Label>
                  <Input name="title" required />
                </div>
                <div className="space-y-2">
                  <Label>Diagnosis</Label>
                  <Textarea name="diagnosis" required />
                </div>
                <div className="space-y-2">
                  <Label>Treatment plan</Label>
                  <Textarea name="treatment_plan" />
                </div>
                <div className="space-y-2">
                  <Label>Allergies</Label>
                  <Input name="allergies" />
                </div>
                <Button className="w-full" type="submit">
                  <Plus className="h-4 w-4" />
                  Save record
                </Button>
              </form>
            </CardContent>
          </Card>
        ) : null}

        <div className={canWrite ? "space-y-3" : "space-y-3 xl:col-span-2"}>
          {records.loading ? <LoadingState label="Loading records" /> : null}
          {records.data?.length ? (
            records.data.map((record) => (
              <Card key={record.id}>
                <CardContent className="p-5">
                  <div className="flex items-center gap-2">
                    <FileHeart className="h-5 w-5 text-primary" />
                    <h3 className="font-semibold">{record.title}</h3>
                  </div>
                  <p className="mt-2 text-sm text-muted-foreground">
                    {record.patient_name} · {record.doctor_name ?? "Clinical team"} · {formatDateTime(record.recorded_at)}
                  </p>
                  <p className="mt-3 text-sm leading-6">{record.diagnosis}</p>
                  {record.treatment_plan ? <p className="mt-2 text-sm leading-6">{record.treatment_plan}</p> : null}
                </CardContent>
              </Card>
            ))
          ) : (
            <EmptyState title="No medical records" text="Clinical notes will appear after care teams save them." />
          )}
        </div>
      </div>
    </div>
  );
}
