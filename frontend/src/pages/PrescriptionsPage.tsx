import { ClipboardPlus } from "lucide-react";
import { FormEvent } from "react";

import { EmptyState } from "../components/common/EmptyState";
import { LoadingState } from "../components/common/LoadingState";
import { PageHeader } from "../components/common/PageHeader";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Textarea } from "../components/ui/textarea";
import { useAuth } from "../context/AuthContext";
import { useResource } from "../hooks/useResource";
import { api } from "../lib/api";
import type { Prescription } from "../types";

function parseMedications(value: FormDataEntryValue | null) {
  return String(value ?? "")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [name, dosage, frequency, duration] = line.split("|").map((part) => part.trim());
      return { name, dosage, frequency, duration };
    });
}

export function PrescriptionsPage() {
  const { role } = useAuth();
  const prescriptions = useResource<Prescription[]>("/prescriptions");
  const canWrite = role === "admin" || role === "doctor";

  const createPrescription = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const payload = Object.fromEntries(form.entries());
    await api.post("/prescriptions", {
      ...payload,
      medications: parseMedications(form.get("medications_text")),
    });
    event.currentTarget.reset();
    await prescriptions.reload();
  };

  return (
    <div>
      <PageHeader title="Prescriptions" description="Medication plans linked to clinical care." />
      <div className="grid gap-5 xl:grid-cols-[420px_1fr]">
        {canWrite ? (
          <Card>
            <CardHeader>
              <CardTitle>Create prescription</CardTitle>
            </CardHeader>
            <CardContent>
              <form className="space-y-3" onSubmit={createPrescription}>
                <div className="space-y-2">
                  <Label>Patient ID</Label>
                  <Input name="patient_id" required />
                </div>
                {role === "admin" ? (
                  <div className="space-y-2">
                    <Label>Doctor ID</Label>
                    <Input name="doctor_id" required />
                  </div>
                ) : null}
                <div className="space-y-2">
                  <Label>Medications</Label>
                  <Textarea name="medications_text" placeholder="Medicine | dosage | frequency | duration" required />
                </div>
                <div className="space-y-2">
                  <Label>Instructions</Label>
                  <Textarea name="instructions" />
                </div>
                <div className="space-y-2">
                  <Label>Valid until</Label>
                  <Input name="valid_until" type="date" />
                </div>
                <Button className="w-full" type="submit">Save prescription</Button>
              </form>
            </CardContent>
          </Card>
        ) : null}

        <div className={canWrite ? "space-y-3" : "space-y-3 xl:col-span-2"}>
          {prescriptions.loading ? <LoadingState label="Loading prescriptions" /> : null}
          {prescriptions.data?.length ? (
            prescriptions.data.map((prescription) => (
              <Card key={prescription.id}>
                <CardContent className="p-5">
                  <div className="flex flex-wrap items-center gap-2">
                    <ClipboardPlus className="h-5 w-5 text-primary" />
                    <p className="font-semibold">{prescription.patient_name}</p>
                    <Badge tone={prescription.status === "active" ? "success" : "neutral"}>{prescription.status}</Badge>
                  </div>
                  <p className="mt-1 text-sm text-muted-foreground">Prescribed by {prescription.doctor_name}</p>
                  <div className="mt-3 space-y-2">
                    {prescription.medications.map((medication, index) => (
                      <div key={`${prescription.id}-${index}`} className="rounded-lg bg-muted p-3 text-sm">
                        {Object.entries(medication)
                          .filter(([, value]) => value)
                          .map(([key, value]) => `${key}: ${value}`)
                          .join(" · ")}
                      </div>
                    ))}
                  </div>
                  {prescription.instructions ? (
                    <p className="mt-3 text-sm leading-6">{prescription.instructions}</p>
                  ) : null}
                </CardContent>
              </Card>
            ))
          ) : (
            <EmptyState title="No prescriptions" text="Medication plans will appear here." />
          )}
        </div>
      </div>
    </div>
  );
}
