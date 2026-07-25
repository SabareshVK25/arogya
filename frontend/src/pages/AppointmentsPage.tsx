import { CalendarDays, Check, X } from "lucide-react";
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
import { formatDateTime, formatMoney } from "../lib/utils";
import type { Appointment, DoctorProfile, Hospital } from "../types";

export function AppointmentsPage() {
  const { role } = useAuth();
  const appointments = useResource<Appointment[]>("/appointments");
  const doctors = useResource<DoctorProfile[]>("/doctors", false);
  const hospitals = useResource<Hospital[]>("/hospitals", false);
  const [submitting, setSubmitting] = useState(false);

  const createAppointment = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const payload = Object.fromEntries(new FormData(event.currentTarget).entries());
    const scheduledAt = payload.scheduled_at ? new Date(String(payload.scheduled_at)).toISOString() : "";
    setSubmitting(true);
    try {
      await api.post("/appointments", { ...payload, scheduled_at: scheduledAt });
      event.currentTarget.reset();
      await appointments.reload();
    } finally {
      setSubmitting(false);
    }
  };

  const updateStatus = async (id: number, status: string) => {
    await api.patch(`/appointments/${id}`, { status });
    await appointments.reload();
  };

  return (
    <div>
      <PageHeader title="Appointment Booking" description="Book, confirm, complete, or cancel consultations." />
      <div className="grid gap-5 xl:grid-cols-[420px_1fr]">
        <Card>
          <CardHeader>
            <CardTitle>Book appointment</CardTitle>
          </CardHeader>
          <CardContent>
            <form className="space-y-3" onSubmit={createAppointment}>
              {role !== "patient" ? (
                <div className="space-y-2">
                  <Label>Patient ID</Label>
                  <Input name="patient_id" required />
                </div>
              ) : null}
              <div className="space-y-2">
                <Label>Doctor</Label>
                <Select name="doctor_id" required>
                  <option value="">Select doctor</option>
                  {doctors.data?.map((doctor) => (
                    <option key={doctor.id} value={doctor.id}>
                      {doctor.user?.full_name} - {doctor.specialty}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Hospital</Label>
                <Select name="hospital_id">
                  <option value="">Use doctor hospital</option>
                  {hospitals.data?.map((hospital) => (
                    <option key={hospital.id} value={hospital.id}>
                      {hospital.name}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Date and time</Label>
                <Input name="scheduled_at" type="datetime-local" required />
              </div>
              <div className="space-y-2">
                <Label>Reason</Label>
                <Input name="reason" required />
              </div>
              <div className="space-y-2">
                <Label>Mode</Label>
                <Select name="mode" defaultValue="in_person">
                  <option value="in_person">In person</option>
                  <option value="telemedicine">Telemedicine</option>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Fee</Label>
                <Input name="fee" type="number" min="0" step="1" placeholder="Consultation fee" required />
              </div>
              <div className="space-y-2">
                <Label>Payment status</Label>
                <Select name="payment_status" defaultValue="unpaid">
                  <option value="unpaid">Unpaid</option>
                  <option value="paid">Paid</option>
                  <option value="waived">Waived</option>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Payment reference</Label>
                <Input name="payment_reference" placeholder="Receipt or transaction ID" />
              </div>
              <div className="space-y-2">
                <Label>Symptoms</Label>
                <Textarea name="symptoms" />
              </div>
              <Button className="w-full" disabled={submitting} type="submit">
                <CalendarDays className="h-4 w-4" />
                Book appointment
              </Button>
            </form>
          </CardContent>
        </Card>

        <div className="space-y-3">
          {appointments.loading ? <LoadingState label="Loading appointments" /> : null}
          {appointments.data?.length ? (
            appointments.data.map((appointment) => (
              <Card key={appointment.id}>
                <CardContent className="p-4">
                  <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-medium">{appointment.reason}</p>
                        <Badge tone={appointment.status === "confirmed" ? "success" : "warning"}>
                          {appointment.status}
                        </Badge>
                        <Badge tone="neutral">{appointment.mode}</Badge>
                        <Badge tone={appointment.payment_status === "paid" ? "success" : "warning"}>
                          {appointment.payment_status ?? "unpaid"}
                        </Badge>
                      </div>
                      <p className="mt-1 text-sm text-muted-foreground">
                        {appointment.doctor?.name} - {appointment.doctor?.specialty}
                      </p>
                      <p className="text-sm text-muted-foreground">{formatDateTime(appointment.scheduled_at)}</p>
                      <p className="mt-2 text-sm">{appointment.symptoms}</p>
                      <p className="mt-2 text-sm font-medium">{formatMoney(appointment.fee)}</p>
                      {appointment.payment_reference ? (
                        <p className="mt-1 text-sm text-muted-foreground">Payment ref: {appointment.payment_reference}</p>
                      ) : null}
                      {appointment.cancellation_reason ? (
                        <p className="mt-1 text-sm text-red-700">Cancelled: {appointment.cancellation_reason}</p>
                      ) : null}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {role !== "patient" ? (
                        <>
                          <Button variant="outline" size="sm" onClick={() => updateStatus(appointment.id, "confirmed")}>
                            <Check className="h-4 w-4" />
                            Confirm
                          </Button>
                          <Button variant="outline" size="sm" onClick={() => updateStatus(appointment.id, "completed")}>
                            Complete
                          </Button>
                          <Button variant="outline" size="sm" onClick={() => updateStatus(appointment.id, "checked_in")}>
                            Check in
                          </Button>
                        </>
                      ) : null}
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={async () => {
                          const cancellation_reason = window.prompt("Reason for cancellation") || "Cancelled";
                          await api.patch(`/appointments/${appointment.id}`, { status: "cancelled", cancellation_reason });
                          await appointments.reload();
                        }}
                      >
                        <X className="h-4 w-4" />
                        Cancel
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))
          ) : (
            <EmptyState title="No appointments" text="Create a booking to start the care workflow." />
          )}
        </div>
      </div>
    </div>
  );
}
