import { Check, UserPlus, X } from "lucide-react";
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
import { useResource } from "../hooks/useResource";
import { api } from "../lib/api";
import type { Role, User } from "../types";

export function AdminUsersPage() {
  const users = useResource<User[]>("/admin/users");
  const [role, setRole] = useState<Role>("patient");

  const createUser = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const payload = Object.fromEntries(new FormData(event.currentTarget).entries());
    await api.post("/admin/users", { ...payload, role });
    event.currentTarget.reset();
    await users.reload();
  };

  const deactivate = async (id: number) => {
    await api.delete(`/admin/users/${id}`);
    await users.reload();
  };

  const reactivate = async (id: number) => {
    await api.patch(`/admin/users/${id}`, { is_active: true });
    await users.reload();
  };

  const setDoctorApproval = async (id: number, approvalStatus: "approved" | "rejected") => {
    const approval_notes =
      approvalStatus === "rejected"
        ? window.prompt("Add rejection reason for this doctor") || "Rejected by admin"
        : window.prompt("Add approval note for this doctor") || "Approved by admin";
    await api.patch(`/admin/users/${id}`, { approval_status: approvalStatus, approval_notes });
    await users.reload();
  };

  return (
    <div>
      <PageHeader
        title="People and approvals"
        description="Review new doctor registrations, manage staff access, and correct account status when a user is disabled by mistake."
      />
      <div className="grid gap-5 xl:grid-cols-[420px_1fr]">
        <Card className="lift-card">
          <CardHeader>
            <CardTitle>Add a person</CardTitle>
          </CardHeader>
          <CardContent>
            <form className="space-y-3" onSubmit={createUser}>
              <div className="space-y-2">
                <Label>Role</Label>
                <Select value={role} onChange={(event) => setRole(event.target.value as Role)}>
                  <option value="patient">Patient</option>
                  <option value="doctor">Doctor</option>
                  <option value="hospital">Hospital</option>
                  <option value="admin">Admin</option>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Full name</Label>
                <Input name="full_name" required />
              </div>
              <div className="space-y-2">
                <Label>Email</Label>
                <Input name="email" type="email" required />
              </div>
              <div className="space-y-2">
                <Label>Password</Label>
                <Input name="password" type="password" minLength={8} required />
              </div>
              {role === "doctor" ? (
                <>
                  <div className="space-y-2">
                    <Label>Registration number</Label>
                    <Input name="registration_number" required />
                  </div>
                  <div className="space-y-2">
                    <Label>Specialty</Label>
                    <Input name="specialty" required />
                  </div>
                  <div className="space-y-2">
                    <Label>License document URL</Label>
                    <Input name="license_document_url" placeholder="https://..." />
                  </div>
                </>
              ) : null}
              {role === "hospital" ? (
                <>
                  <div className="space-y-2">
                    <Label>Hospital name</Label>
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
                </>
              ) : null}
              <Button className="w-full" type="submit">
                <UserPlus className="h-4 w-4" />
                Add account
              </Button>
            </form>
          </CardContent>
        </Card>

        <div className="space-y-3">
          {users.loading ? <LoadingState label="Loading users" /> : null}
          {users.data?.length ? (
            users.data.map((user) => (
              <Card
                key={user.id}
                className={
                  user.role === "doctor" && user.approval_status === "pending"
                    ? "lift-card border-amber-200 bg-amber-50/70"
                    : "lift-card"
                }
              >
                <CardContent className="flex flex-col gap-4 p-5 lg:flex-row lg:items-center lg:justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <div className="mr-1 flex h-10 w-10 items-center justify-center rounded-lg bg-slate-950 text-sm font-semibold text-white">
                        {user.full_name
                          .split(" ")
                          .map((part) => part[0])
                          .join("")
                          .slice(0, 2)
                          .toUpperCase()}
                      </div>
                      <p className="font-semibold">{user.full_name}</p>
                      <Badge tone="neutral">{user.role}</Badge>
                      <Badge tone={user.is_active ? "success" : "danger"}>
                        {user.is_active ? "active" : "inactive"}
                      </Badge>
                      {user.role === "doctor" ? (
                        <Badge
                          tone={
                            user.approval_status === "approved"
                              ? "success"
                              : user.approval_status === "rejected"
                                ? "danger"
                                : "warning"
                          }
                        >
                          {user.approval_status ?? "approved"}
                        </Badge>
                      ) : null}
                    </div>
                    <p className="mt-1 text-sm text-muted-foreground">{user.email}</p>
                    {user.doctor_profile ? (
                      <p className="mt-1 text-sm text-muted-foreground">
                        {user.doctor_profile.specialty} - Reg {user.doctor_profile.registration_number}
                      </p>
                    ) : null}
                    {user.license_document_url ? (
                      <a
                        className="mt-1 inline-block text-sm font-semibold text-primary"
                        href={user.license_document_url}
                        target="_blank"
                        rel="noreferrer"
                      >
                        View license document
                      </a>
                    ) : null}
                    {user.approval_notes ? (
                      <p className="mt-2 rounded-lg bg-white/70 p-2 text-sm text-muted-foreground">
                        Review note: {user.approval_notes}
                      </p>
                    ) : null}
                    {user.role === "doctor" && user.approval_status === "pending" ? (
                      <p className="mt-2 text-sm text-amber-800">Waiting for admin review before this doctor can sign in.</p>
                    ) : null}
                  </div>
                  <div className="flex flex-wrap gap-2 lg:justify-end">
                    {user.role === "doctor" && user.approval_status !== "approved" ? (
                      <Button variant="outline" size="sm" onClick={() => setDoctorApproval(user.id, "approved")}>
                        <Check className="h-4 w-4" />
                        Approve
                      </Button>
                    ) : null}
                    {user.role === "doctor" && user.approval_status !== "rejected" ? (
                      <Button variant="outline" size="sm" onClick={() => setDoctorApproval(user.id, "rejected")}>
                        <X className="h-4 w-4" />
                        Reject
                      </Button>
                    ) : null}
                    {user.is_active ? (
                      <Button variant="outline" size="sm" onClick={() => deactivate(user.id)}>
                        Deactivate
                      </Button>
                    ) : (
                      <Button variant="outline" size="sm" onClick={() => reactivate(user.id)}>
                        Reactivate
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))
          ) : (
            <EmptyState title="No people found" text="New patients, doctors, hospitals, and admins will appear here as accounts are created." />
          )}
        </div>
      </div>
    </div>
  );
}
