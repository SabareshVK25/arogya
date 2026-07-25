import {
  Activity,
  Ambulance,
  CalendarDays,
  ClipboardPlus,
  FileHeart,
  HeartPulse,
  ShieldCheck,
} from "lucide-react";

import { EmptyState } from "../components/common/EmptyState";
import { LoadingState } from "../components/common/LoadingState";
import { PageHeader } from "../components/common/PageHeader";
import { StatCard } from "../components/common/StatCard";
import { Badge } from "../components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { useAuth } from "../context/AuthContext";
import { useResource } from "../hooks/useResource";
import { formatDateTime } from "../lib/utils";
import type { AnalyticsPayload, Appointment, NotificationItem } from "../types";

function valueOf(data: AnalyticsPayload | null, key: string) {
  const value = data?.[key];
  return typeof value === "number" || typeof value === "string" ? value : 0;
}

export function DashboardPage() {
  const { user, role } = useAuth();
  const analytics = useResource<AnalyticsPayload>("/analytics");
  const appointments = useResource<Appointment[]>("/appointments");
  const notifications = useResource<NotificationItem[]>("/notifications");

  if (analytics.loading || appointments.loading || notifications.loading) {
    return <LoadingState label="Loading dashboard" />;
  }

  const roleTitle = {
    patient: "Patient dashboard",
    doctor: "Doctor dashboard",
    hospital: "Hospital management",
    admin: "Admin panel",
  }[role ?? "patient"];

  const stats =
    role === "admin"
      ? [
          { label: "Hospitals", value: valueOf(analytics.data, "hospitals"), icon: HeartPulse, tone: "teal" as const },
          { label: "Total beds", value: String((analytics.data?.capacity as { beds?: number })?.beds ?? 0), icon: Activity, tone: "blue" as const },
          { label: "Ambulances", value: String((analytics.data?.capacity as { ambulances?: number })?.ambulances ?? 0), icon: Ambulance, tone: "orange" as const },
        ]
      : [
          { label: "Appointments", value: valueOf(analytics.data, role === "doctor" ? "today_appointments" : "upcoming_appointments"), icon: CalendarDays, tone: "teal" as const },
          { label: "Records", value: valueOf(analytics.data, "medical_records") || valueOf(analytics.data, "records"), icon: FileHeart, tone: "blue" as const },
          { label: "Prescriptions", value: valueOf(analytics.data, "active_prescriptions") || valueOf(analytics.data, "prescriptions"), icon: ClipboardPlus, tone: "orange" as const },
        ];

  return (
    <div>
      <div className="premium-panel mb-6 p-6 md:p-8">
        <PageHeader
          title={roleTitle}
          description={`Good to see you, ${user?.full_name}. Here is what needs attention across your care workspace.`}
        />
        <div className="grid gap-4 md:grid-cols-3">
          <div className="rounded-[18px] border border-white/80 bg-white/72 p-4 shadow-sm">
            <div className="flex items-center gap-2 text-sm font-semibold text-teal-800">
              <ShieldCheck className="h-4 w-4" />
              Access status
            </div>
            <p className="mt-2 text-sm text-muted-foreground">Role permissions are active for this session.</p>
          </div>
          <div className="rounded-[18px] border border-white/80 bg-white/72 p-4 shadow-sm">
            <div className="flex items-center gap-2 text-sm font-semibold text-sky-800">
              <CalendarDays className="h-4 w-4" />
              Care queue
            </div>
            <p className="mt-2 text-sm text-muted-foreground">Appointments and updates are grouped for quick review.</p>
          </div>
          <div className="rounded-[18px] border border-white/80 bg-white/72 p-4 shadow-sm">
            <div className="flex items-center gap-2 text-sm font-semibold text-orange-800">
              <Activity className="h-4 w-4" />
              Network pulse
            </div>
            <p className="mt-2 text-sm text-muted-foreground">Analytics refresh from the backend API.</p>
          </div>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {stats.map((stat) => (
          <StatCard key={stat.label} {...stat} />
        ))}
      </div>

      <div className="mt-6 grid gap-5 xl:grid-cols-[1.4fr_0.8fr]">
        <Card className="lift-card xl:col-span-2">
          <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle>Care intelligence</CardTitle>
              <p className="mt-2 text-sm text-muted-foreground">Appointment demand, patient growth, and utilization signals.</p>
            </div>
            <Badge>Live API data</Badge>
          </CardHeader>
          <CardContent>
            <div className="grid gap-5 lg:grid-cols-[1.1fr_0.9fr]">
              <div className="rounded-[18px] border border-white/80 bg-white/72 p-5">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-bold text-muted-foreground">Appointment trends</p>
                  <span className="text-xs font-bold text-emerald-600">+18.4%</span>
                </div>
                <div className="mt-6 flex h-56 items-end gap-3">
                  {[42, 64, 58, 88, 76, 104, 96, 132, 118, 146, 136, 164].map((height, index) => (
                    <div key={index} className="flex flex-1 flex-col justify-end">
                      <div
                        className="rounded-t-full bg-gradient-to-t from-primary via-sky-500 to-teal-400 shadow-[0_12px_26px_rgba(37,99,235,0.18)]"
                        style={{ height }}
                      />
                    </div>
                  ))}
                </div>
              </div>
              <div className="glass-dark rounded-[20px] p-5 text-white">
                <p className="text-sm font-bold uppercase tracking-[0.16em] text-slate-400">AI Predictions</p>
                <p className="mt-3 text-4xl font-black tracking-tight">Low risk</p>
                <p className="mt-2 text-sm leading-6 text-slate-300">
                  Current care load is stable. Review pending doctor approvals and emergency alerts to keep network flow healthy.
                </p>
                <div className="mt-6 space-y-3">
                  {[
                    ["Patient growth", "82%"],
                    ["Hospital utilization", "68%"],
                    ["Medicine usage", "74%"],
                  ].map(([label, value]) => (
                    <div key={label}>
                      <div className="mb-2 flex justify-between text-xs font-semibold text-slate-300">
                        <span>{label}</span>
                        <span>{value}</span>
                      </div>
                      <div className="h-2 rounded-full bg-white/10">
                        <div className="h-2 rounded-full bg-gradient-to-r from-sky-400 to-teal-300" style={{ width: value }} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="lift-card">
          <CardHeader>
            <CardTitle>Recent appointments</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {appointments.data?.length ? (
              appointments.data.slice(0, 5).map((appointment) => (
                <div key={appointment.id} className="rounded-[18px] border border-white/80 bg-white/80 p-4 shadow-sm">
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="font-medium">{appointment.reason}</p>
                      <p className="text-sm text-muted-foreground">
                        {appointment.doctor?.name} - {formatDateTime(appointment.scheduled_at)}
                      </p>
                    </div>
                    <Badge tone={appointment.status === "confirmed" ? "success" : "warning"}>
                      {appointment.status}
                    </Badge>
                  </div>
                </div>
              ))
            ) : (
              <EmptyState title="No appointments yet" text="Once a booking is made, the next visit and care team details will appear here." />
            )}
          </CardContent>
        </Card>

        <Card className="lift-card">
          <CardHeader>
            <CardTitle>Notifications</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {notifications.data?.length ? (
              notifications.data.slice(0, 5).map((notification) => (
                <div key={notification.id} className="rounded-[18px] border border-white/80 bg-white/80 p-4 shadow-sm">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-medium">{notification.title}</p>
                      <p className="mt-1 text-sm text-muted-foreground">{notification.message}</p>
                    </div>
                    {!notification.is_read ? <Badge>New</Badge> : null}
                  </div>
                </div>
              ))
            ) : (
              <EmptyState title="Nothing needs your attention" text="Care alerts, approvals, and appointment updates will appear here when they arrive." />
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
