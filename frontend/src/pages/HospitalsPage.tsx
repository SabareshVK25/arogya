import { Building2, Plus } from "lucide-react";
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
import type { Hospital } from "../types";

export function HospitalsPage() {
  const { role } = useAuth();
  const hospitals = useResource<Hospital[]>("/hospitals", false);
  const canManage = role === "admin" || role === "hospital";

  const createHospital = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const payload = Object.fromEntries(new FormData(event.currentTarget).entries());
    await api.post("/hospitals", payload);
    event.currentTarget.reset();
    await hospitals.reload();
  };

  return (
    <div>
      <PageHeader title="Hospital Management" description="Facilities, emergency capacity, and service coverage." />
      <div className="grid gap-5 xl:grid-cols-[420px_1fr]">
        {canManage ? (
          <Card>
            <CardHeader>
              <CardTitle>Add hospital</CardTitle>
            </CardHeader>
            <CardContent>
              <form className="space-y-3" onSubmit={createHospital}>
                <div className="space-y-2">
                  <Label>Name</Label>
                  <Input name="name" required />
                </div>
                <div className="space-y-2">
                  <Label>Registration number</Label>
                  <Input name="registration_number" required />
                </div>
                <div className="space-y-2">
                  <Label>District</Label>
                  <Input name="district" required />
                </div>
                <div className="space-y-2">
                  <Label>Address</Label>
                  <Textarea name="address" required />
                </div>
                <div className="grid gap-3 sm:grid-cols-3">
                  <div className="space-y-2">
                    <Label>Beds</Label>
                    <Input name="bed_capacity" type="number" />
                  </div>
                  <div className="space-y-2">
                    <Label>ICU</Label>
                    <Input name="icu_beds" type="number" />
                  </div>
                  <div className="space-y-2">
                    <Label>Ambulances</Label>
                    <Input name="ambulance_count" type="number" />
                  </div>
                </div>
                <Button className="w-full" type="submit">
                  <Plus className="h-4 w-4" />
                  Add hospital
                </Button>
              </form>
            </CardContent>
          </Card>
        ) : null}

        <div className={canManage ? "space-y-3" : "space-y-3 xl:col-span-2"}>
          {hospitals.loading ? <LoadingState label="Loading hospitals" /> : null}
          {hospitals.data?.length ? (
            hospitals.data.map((hospital) => (
              <Card key={hospital.id}>
                <CardContent className="p-5">
                  <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <Building2 className="h-5 w-5 text-primary" />
                        <h3 className="font-semibold">{hospital.name}</h3>
                        {hospital.emergency_available ? <Badge tone="success">Emergency</Badge> : null}
                      </div>
                      <p className="mt-1 text-sm text-muted-foreground">
                        {hospital.district} · {hospital.registration_number}
                      </p>
                      <p className="mt-2 text-sm">{hospital.address}</p>
                    </div>
                    <div className="grid grid-cols-3 gap-2 text-center text-sm">
                      <div className="rounded-lg bg-muted p-3">
                        <p className="font-semibold">{hospital.bed_capacity ?? 0}</p>
                        <p className="text-xs text-muted-foreground">Beds</p>
                      </div>
                      <div className="rounded-lg bg-muted p-3">
                        <p className="font-semibold">{hospital.icu_beds ?? 0}</p>
                        <p className="text-xs text-muted-foreground">ICU</p>
                      </div>
                      <div className="rounded-lg bg-muted p-3">
                        <p className="font-semibold">{hospital.ambulance_count ?? 0}</p>
                        <p className="text-xs text-muted-foreground">Amb</p>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))
          ) : (
            <EmptyState title="No hospitals" text="Registered facilities will appear here." />
          )}
        </div>
      </div>
    </div>
  );
}
