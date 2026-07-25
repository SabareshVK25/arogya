import { Activity, ArrowRight, Building2, HeartPulse, Home, LogIn, ShieldCheck, Stethoscope } from "lucide-react";
import { FormEvent, useState } from "react";
import { Link } from "react-router-dom";

import { Button } from "../components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { useAuth } from "../context/AuthContext";

export function LoginPage() {
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await login(email, password);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to sign in");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="medical-band flex min-h-screen items-center justify-center px-4 py-8">
      <div className="page-enter grid w-full max-w-6xl gap-8 lg:grid-cols-[1fr_440px] lg:items-center">
        <section className="premium-panel p-6 md:p-8">
          <div className="flex items-center gap-3">
            <div className="rounded-2xl bg-primary p-3 text-primary-foreground shadow-[0_18px_38px_rgba(37,99,235,0.24)]">
              <HeartPulse className="h-7 w-7" />
            </div>
            <div>
              <h1 className="text-3xl font-black tracking-tight">Arogya 3.0</h1>
              <p className="text-muted-foreground">State healthcare access, operations, and clinical continuity.</p>
            </div>
          </div>

          <div className="mt-10 grid gap-4 md:grid-cols-3">
            {[
              { label: "Verified access", icon: ShieldCheck, text: "Patient, doctor, hospital, and admin controls." },
              { label: "Care flow", icon: Activity, text: "Appointments, records, reports, and pharmacy in one place." },
              { label: "Facility view", icon: Building2, text: "Hospital capacity and emergency coordination." },
            ].map((item) => (
              <div key={item.label} className="rounded-[18px] border border-white/80 bg-white/80 p-4 shadow-sm">
                <item.icon className="h-5 w-5 text-primary" />
                <p className="mt-3 text-sm font-semibold">{item.label}</p>
                <p className="mt-1 text-sm leading-6 text-muted-foreground">{item.text}</p>
              </div>
            ))}
          </div>

          <div className="mt-8 grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
            <div className="clinical-strip rounded-[18px] border border-white/80 p-5">
              <div className="flex items-center gap-2 text-sm font-semibold text-teal-900">
                <Stethoscope className="h-4 w-4" />
                Clinical access is governed
              </div>
              <p className="mt-2 text-sm leading-6 text-teal-900">
                Doctors can register freely, but clinical access opens only after admin approval. Patients can book care, track records, and follow updates from one place.
              </p>
            </div>
            <div className="rounded-[18px] border border-white/80 bg-slate-950 p-5 text-white shadow-[0_20px_55px_rgba(15,23,42,0.18)]">
              <p className="text-sm text-slate-300">Today in network</p>
              <div className="mt-4 grid grid-cols-3 gap-3 text-center">
                <div>
                  <p className="text-2xl font-semibold">24</p>
                  <p className="text-xs text-slate-400">Bookings</p>
                </div>
                <div>
                  <p className="text-2xl font-semibold">8</p>
                  <p className="text-xs text-slate-400">Reviews</p>
                </div>
                <div>
                  <p className="text-2xl font-semibold">3</p>
                  <p className="text-xs text-slate-400">Alerts</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <Card className="lift-card shadow-[0_28px_90px_rgba(15,23,42,0.12)]">
          <CardHeader>
            <CardTitle className="text-xl">Welcome back</CardTitle>
            <CardDescription>Sign in to continue your care work.</CardDescription>
          </CardHeader>
          <CardContent>
            <form className="space-y-4" onSubmit={handleSubmit}>
              <div className="space-y-2">
                <Label htmlFor="email">Email address</Label>
                <Input
                  id="email"
                  type="email"
                  value={email}
                  placeholder="name@example.com"
                  onChange={(event) => setEmail(event.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  type="password"
                  value={password}
                  placeholder="Enter your password"
                  onChange={(event) => setPassword(event.target.value)}
                />
              </div>
              {error ? <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p> : null}
              <Button className="w-full" type="submit" disabled={submitting}>
                <LogIn className="h-4 w-4" />
                {submitting ? "Signing in" : "Sign in"}
                {!submitting ? <ArrowRight className="h-4 w-4" /> : null}
              </Button>
            </form>
            <p className="mt-4 text-center text-sm text-muted-foreground">
              Need an account?{" "}
              <Link className="font-medium text-primary" to="/register">
                Register
              </Link>
            </p>
            <p className="mt-3 text-center text-sm text-muted-foreground">
              <Link className="inline-flex items-center gap-1 font-medium text-primary" to="/home">
                <Home className="h-3.5 w-3.5" />
                View public site
              </Link>
            </p>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
