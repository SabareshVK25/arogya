import { FormEvent, useState } from "react";
import { Link } from "react-router-dom";

import { Button } from "../components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Select } from "../components/ui/select";
import { Textarea } from "../components/ui/textarea";
import { useAuth } from "../context/AuthContext";
import type { Role } from "../types";

export function RegisterPage() {
  const { register } = useAuth();
  const [role, setRole] = useState<Role>("patient");
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    setMessage(null);
    const form = new FormData(event.currentTarget);
    const payload = Object.fromEntries(form.entries());
    try {
      await register({ ...payload, role });
      if (role === "doctor") {
        setMessage("Doctor registration submitted. Admin approval is required before login.");
        event.currentTarget.reset();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to register");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="medical-band flex min-h-screen items-center justify-center px-4 py-8">
      <Card className="w-full max-w-2xl shadow-medical">
        <CardHeader>
          <CardTitle>Create account</CardTitle>
          <CardDescription>Register with the role that matches your healthcare workflow.</CardDescription>
        </CardHeader>
        <CardContent>
          <form className="grid gap-4 sm:grid-cols-2" onSubmit={handleSubmit}>
            <div className="space-y-2">
              <Label>Role</Label>
              <Select value={role} onChange={(event) => setRole(event.target.value as Role)}>
                <option value="patient">Patient</option>
                <option value="doctor">Doctor</option>
                <option value="hospital">Hospital</option>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="full_name">Full name</Label>
              <Input id="full_name" name="full_name" required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input id="email" name="email" type="email" required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="phone">Phone</Label>
              <Input id="phone" name="phone" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input id="password" name="password" type="password" minLength={8} required />
            </div>
            {role === "patient" ? (
              <>
                <div className="space-y-2">
                  <Label htmlFor="district">District</Label>
                  <Input id="district" name="district" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="blood_group">Blood group</Label>
                  <Input id="blood_group" name="blood_group" />
                </div>
              </>
            ) : null}
            {role === "doctor" ? (
              <>
                <div className="space-y-2">
                  <Label htmlFor="registration_number">Registration number</Label>
                  <Input id="registration_number" name="registration_number" required />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="specialty">Specialty</Label>
                  <Input id="specialty" name="specialty" required />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="qualification">Qualification</Label>
                  <Input id="qualification" name="qualification" />
                </div>
              </>
            ) : null}
            {role === "hospital" ? (
              <>
                <div className="space-y-2">
                  <Label htmlFor="name">Hospital name</Label>
                  <Input id="name" name="name" required />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="registration_number">Registration number</Label>
                  <Input id="registration_number" name="registration_number" required />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="district">District</Label>
                  <Input id="district" name="district" required />
                </div>
                <div className="space-y-2 sm:col-span-2">
                  <Label htmlFor="address">Address</Label>
                  <Textarea id="address" name="address" required />
                </div>
              </>
            ) : null}
            {message ? (
              <p className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700 sm:col-span-2">{message}</p>
            ) : null}
            {error ? <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700 sm:col-span-2">{error}</p> : null}
            <Button className="sm:col-span-2" type="submit" disabled={submitting}>
              {submitting ? "Creating account" : "Create account"}
            </Button>
          </form>
          <p className="mt-4 text-center text-sm text-muted-foreground">
            Already registered?{" "}
            <Link className="font-medium text-primary" to="/login">
              Sign in
            </Link>
          </p>
        </CardContent>
      </Card>
    </main>
  );
}
