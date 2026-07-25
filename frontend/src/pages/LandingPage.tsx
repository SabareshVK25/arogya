import {
  Activity,
  Ambulance,
  ArrowRight,
  BarChart3,
  Bot,
  Building2,
  CalendarDays,
  ChevronDown,
  ClipboardPlus,
  FileHeart,
  HeartPulse,
  Hospital,
  LockKeyhole,
  Menu,
  Moon,
  Pill,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  Users,
  X,
} from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";

import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import { Card, CardContent } from "../components/ui/card";
import { cn } from "../lib/utils";

const navLinks = [
  "Home",
  "Services",
  "Doctors",
  "Hospitals",
  "Emergency",
  "AI Assistant",
  "About",
  "Contact",
];

const services = [
  { title: "AI Diagnosis", text: "Guided symptom triage with risk-aware recommendations.", icon: Bot },
  { title: "Doctor Consultation", text: "Verified specialists with approvals and availability controls.", icon: Stethoscope },
  { title: "Appointments", text: "Booking, payment status, check-in, reschedule, and cancellation flows.", icon: CalendarDays },
  { title: "Medical Records", text: "Longitudinal health timelines, reports, prescriptions, and access logs.", icon: FileHeart },
  { title: "Medicine Reminder", text: "Pharmacy inventory, prescription continuity, and refill readiness.", icon: Pill },
  { title: "Emergency", text: "Ambulance coordination, critical alerts, and hospital capacity view.", icon: Ambulance },
  { title: "Health Analytics", text: "Disease trends, utilization signals, and operational decision support.", icon: BarChart3 },
  { title: "Hospital Management", text: "Beds, departments, equipment, and care-team operations.", icon: Building2 },
  { title: "Government Portal", text: "Scheme discovery and public health program coordination.", icon: ShieldCheck },
];

const stats = [
  { value: "1.2M+", label: "Patients ready" },
  { value: "8,400+", label: "Doctors networked" },
  { value: "650+", label: "Hospitals onboardable" },
  { value: "24/7", label: "Emergency visibility" },
];

const faqs = [
  "Can hospitals manage doctors, beds, emergency status, and equipment?",
  "Can doctors register before admin approval?",
  "Can patients book appointments with fee and payment details?",
  "Can admins approve, reject, deactivate, and reactivate users?",
];

export function LandingPage() {
  const [open, setOpen] = useState(false);

  return (
    <main className="medical-band min-h-screen overflow-hidden text-slate-950">
      <header className="sticky top-0 z-40 border-b border-white/70 bg-white/78 backdrop-blur-2xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 lg:px-8">
          <Link to="/home" className="flex items-center gap-3">
            <div className="rounded-2xl bg-primary p-2.5 text-white shadow-[0_18px_42px_rgba(37,99,235,0.24)]">
              <HeartPulse className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-bold tracking-tight">Arogya 3.0</p>
              <p className="text-xs text-muted-foreground">Tamil Nadu health cloud</p>
            </div>
          </Link>

          <nav className="hidden items-center gap-1 lg:flex">
            {navLinks.map((item) => (
              <a
                key={item}
                href={`#${item.toLowerCase().replaceAll(" ", "-")}`}
                className="rounded-full px-3 py-2 text-sm font-semibold text-slate-600 transition hover:bg-white hover:text-slate-950"
              >
                {item}
              </a>
            ))}
          </nav>

          <div className="hidden items-center gap-2 lg:flex">
            <Button variant="ghost" size="icon" aria-label="Toggle dark mode preview">
              <Moon className="h-4 w-4" />
            </Button>
            <Button asChild variant="outline">
              <Link to="/login">Login</Link>
            </Button>
            <Button asChild>
              <Link to="/register">Register</Link>
            </Button>
          </div>

          <Button className="lg:hidden" variant="ghost" size="icon" onClick={() => setOpen(true)}>
            <Menu className="h-5 w-5" />
          </Button>
        </div>
      </header>

      {open ? (
        <div className="fixed inset-0 z-50 bg-slate-950/35 backdrop-blur-sm lg:hidden">
          <div className="ml-auto h-full w-80 max-w-[88vw] bg-white p-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <p className="font-bold">Arogya 3.0</p>
              <Button variant="ghost" size="icon" onClick={() => setOpen(false)}>
                <X className="h-5 w-5" />
              </Button>
            </div>
            <nav className="mt-6 grid gap-2">
              {navLinks.map((item) => (
                <a
                  key={item}
                  href={`#${item.toLowerCase().replaceAll(" ", "-")}`}
                  onClick={() => setOpen(false)}
                  className="rounded-2xl px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100"
                >
                  {item}
                </a>
              ))}
            </nav>
            <div className="mt-6 grid gap-2">
              <Button asChild variant="outline">
                <Link to="/login">Login</Link>
              </Button>
              <Button asChild>
                <Link to="/register">Register</Link>
              </Button>
            </div>
          </div>
        </div>
      ) : null}

      <section id="home" className="relative">
        <div className="mx-auto grid min-h-[calc(100vh-4rem)] max-w-7xl content-center gap-10 px-4 py-12 lg:px-8">
          <div className="animate-fade-up max-w-4xl">
            <Badge className="mb-5 bg-white/80 text-primary ring-primary/15">
              <Sparkles className="mr-1 h-3.5 w-3.5" />
              Enterprise healthcare operating system
            </Badge>
            <h1 className="max-w-5xl text-5xl font-black leading-[0.98] tracking-tight text-slate-950 md:text-7xl">
              AI-Powered Digital Healthcare Platform
            </h1>
            <p className="mt-6 max-w-2xl text-lg leading-8 text-slate-600">
              Arogya 3.0 connects patients, doctors, hospitals, pharmacies, emergency teams, and public health schemes into one secure care network.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Button asChild size="default" className="h-12 px-6">
                <Link to="/register">
                  Book Appointment
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button asChild variant="outline" className="h-12 px-6">
                <a href="#services">Explore Features</a>
              </Button>
            </div>
          </div>

          <div className="grid gap-4 lg:grid-cols-[1.15fr_0.85fr]">
            <div className="premium-panel animate-fade-up p-5">
              <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                <div>
                  <p className="text-sm font-bold text-slate-500">Live state command center</p>
                  <h2 className="mt-1 text-2xl font-black tracking-tight">Care network overview</h2>
                </div>
                <Badge tone="success">Operational</Badge>
              </div>
              <div className="mt-5 grid gap-4 md:grid-cols-4">
                {stats.map((stat) => (
                  <div key={stat.label} className="rounded-[18px] border border-white/80 bg-white/76 p-4 shadow-sm">
                    <p className="text-2xl font-black tracking-tight">{stat.value}</p>
                    <p className="mt-1 text-xs font-semibold text-muted-foreground">{stat.label}</p>
                  </div>
                ))}
              </div>
              <div className="mt-5 grid gap-4 lg:grid-cols-[0.85fr_1.15fr]">
                <div className="glass-dark rounded-[20px] p-5 text-white">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-[0.16em] text-slate-400">Emergency</p>
                      <p className="mt-2 text-3xl font-black">03 alerts</p>
                    </div>
                    <Ambulance className="h-8 w-8 text-sky-300" />
                  </div>
                  <div className="mt-5 space-y-3">
                    {["ICU bed request", "Ambulance dispatch", "Critical lab escalation"].map((item, index) => (
                      <div key={item} className="flex items-center justify-between rounded-2xl bg-white/8 p-3">
                        <span className="text-sm text-slate-200">{item}</span>
                        <span className={cn("h-2.5 w-2.5 rounded-full", index === 0 ? "bg-red-400" : "bg-emerald-400")} />
                      </div>
                    ))}
                  </div>
                </div>
                <div className="rounded-[20px] border border-white/80 bg-white/76 p-5">
                  <div className="flex items-center justify-between">
                    <p className="font-bold">Appointment trends</p>
                    <Badge>Realtime</Badge>
                  </div>
                  <div className="mt-6 flex h-44 items-end gap-3">
                    {[44, 68, 52, 82, 64, 96, 74, 110, 88, 126, 104, 138].map((height, index) => (
                      <div key={index} className="flex flex-1 flex-col justify-end">
                        <div
                          className="rounded-t-full bg-gradient-to-t from-primary to-teal-400 shadow-[0_10px_24px_rgba(37,99,235,0.18)]"
                          style={{ height }}
                        />
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="animate-fade-up grid gap-4">
              <Card className="lift-card">
                <CardContent className="p-5">
                  <div className="flex items-start gap-4">
                    <div className="rounded-2xl bg-blue-50 p-3 text-primary">
                      <LockKeyhole className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="font-bold">Secure role-based access</p>
                      <p className="mt-1 text-sm leading-6 text-muted-foreground">
                        Patient, doctor, hospital, and admin flows stay separated with JWT authentication and admin approvals.
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
              <Card className="lift-card">
                <CardContent className="p-5">
                  <div className="flex items-start gap-4">
                    <div className="rounded-2xl bg-teal-50 p-3 text-teal-700">
                      <Bot className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="font-bold">Floating AI care assistant</p>
                      <p className="mt-1 text-sm leading-6 text-muted-foreground">
                        Symptom guidance, report explanation, prescription help, and patient-friendly recommendations.
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
              <Card className="lift-card">
                <CardContent className="p-5">
                  <div className="flex items-start gap-4">
                    <div className="rounded-2xl bg-amber-50 p-3 text-amber-700">
                      <Hospital className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="font-bold">Hospital capacity intelligence</p>
                      <p className="mt-1 text-sm leading-6 text-muted-foreground">
                        Beds, departments, equipment, doctors, and emergency readiness in one operational view.
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </section>

      <section id="services" className="mx-auto max-w-7xl px-4 py-20 lg:px-8">
        <div className="max-w-3xl">
          <Badge>Platform modules</Badge>
          <h2 className="mt-4 text-4xl font-black tracking-tight md:text-5xl">Everything a modern public health network needs.</h2>
          <p className="mt-4 text-lg leading-8 text-muted-foreground">
            Each module is designed for real workflows: approvals, appointments, records, pharmacy, analytics, emergency response, and government schemes.
          </p>
        </div>
        <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {services.map((service) => (
            <Card key={service.title} className="lift-card">
              <CardContent className="p-6">
                <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-50 to-teal-50 text-primary ring-1 ring-blue-100">
                  <service.icon className="h-5 w-5" />
                </div>
                <h3 className="text-lg font-black tracking-tight">{service.title}</h3>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">{service.text}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      <section id="doctors" className="bg-slate-950 py-20 text-white">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 lg:grid-cols-[0.9fr_1.1fr] lg:px-8">
          <div>
            <Badge className="bg-white/10 text-sky-200 ring-white/15">Verified professionals</Badge>
            <h2 className="mt-4 text-4xl font-black tracking-tight md:text-5xl">Doctor onboarding with real governance.</h2>
            <p className="mt-4 text-lg leading-8 text-slate-300">
              Doctors can register, upload license details, and wait for admin approval. Only approved doctors can sign in and receive bookings.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {["License review", "Approval notes", "Availability calendar", "Performance analytics"].map((item, index) => (
              <div key={item} className="rounded-[20px] border border-white/10 bg-white/[0.06] p-5 backdrop-blur">
                <p className="text-3xl font-black text-sky-300">0{index + 1}</p>
                <p className="mt-4 font-bold">{item}</p>
                <p className="mt-2 text-sm leading-6 text-slate-400">Built into the admin and doctor workflow.</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="hospitals" className="mx-auto max-w-7xl px-4 py-20 lg:px-8">
        <div className="premium-panel grid gap-8 p-6 md:p-8 lg:grid-cols-[1fr_1fr]">
          <div>
            <Badge>Hospital operations</Badge>
            <h2 className="mt-4 text-4xl font-black tracking-tight">Capacity, departments, emergency state, and equipment.</h2>
            <p className="mt-4 text-lg leading-8 text-muted-foreground">
              Designed for hospital administrators who need dense, reliable, repeatable operational tools without visual noise.
            </p>
          </div>
          <div className="grid gap-3">
            {[
              ["Available beds", "428", "bg-emerald-50 text-emerald-700"],
              ["Active doctors", "186", "bg-blue-50 text-blue-700"],
              ["Emergency units", "32", "bg-red-50 text-red-700"],
              ["Equipment checks", "94%", "bg-amber-50 text-amber-700"],
            ].map(([label, value, color]) => (
              <div key={label} className="flex items-center justify-between rounded-[18px] border border-white/80 bg-white/76 p-4">
                <span className="font-semibold text-slate-600">{label}</span>
                <span className={cn("rounded-full px-3 py-1 text-sm font-black", color)}>{value}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="emergency" className="mx-auto max-w-7xl px-4 pb-20 lg:px-8">
        <div className="grid gap-6 lg:grid-cols-3">
          <Card className="lift-card lg:col-span-2">
            <CardContent className="p-6">
              <div className="flex items-center gap-3">
                <div className="rounded-2xl bg-red-50 p-3 text-red-600">
                  <Ambulance className="h-6 w-6" />
                </div>
                <div>
                  <h2 className="text-2xl font-black tracking-tight">Emergency command</h2>
                  <p className="text-sm text-muted-foreground">Critical patient, ambulance, and facility coordination.</p>
                </div>
              </div>
              <div className="mt-6 grid gap-3 md:grid-cols-3">
                {["Critical alerts", "Ambulance dispatch", "Bed matching"].map((item) => (
                  <div key={item} className="rounded-[18px] bg-slate-50 p-4">
                    <p className="font-bold">{item}</p>
                    <div className="mt-4 h-2 rounded-full bg-slate-200">
                      <div className="h-2 w-3/4 rounded-full bg-gradient-to-r from-red-500 to-amber-400" />
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
          <Card className="lift-card">
            <CardContent className="p-6">
              <p className="text-sm font-bold uppercase tracking-[0.16em] text-muted-foreground">Response SLA</p>
              <p className="mt-3 text-5xl font-black tracking-tight">04m</p>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">Target triage response for emergency escalation workflows.</p>
            </CardContent>
          </Card>
        </div>
      </section>

      <section id="ai-assistant" className="mx-auto max-w-7xl px-4 pb-20 lg:px-8">
        <div className="glass-dark relative overflow-hidden rounded-[28px] p-6 text-white md:p-10">
          <div className="max-w-3xl">
            <Badge className="bg-white/10 text-teal-200 ring-white/15">AI Assistant</Badge>
            <h2 className="mt-4 text-4xl font-black tracking-tight md:text-5xl">Human-friendly intelligence for everyday care questions.</h2>
            <p className="mt-4 text-lg leading-8 text-slate-300">
              Suggested questions, triage guidance, report explanation, prescription support, and smart next steps in a calm clinical interface.
            </p>
          </div>
          <div className="mt-8 grid gap-3 md:grid-cols-3">
            {["Explain my lab report", "Check fever symptoms", "What does this prescription mean?"].map((item) => (
              <div key={item} className="rounded-[18px] border border-white/10 bg-white/[0.06] p-4 text-sm font-semibold text-slate-200">
                {item}
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="about" className="mx-auto max-w-7xl px-4 pb-20 lg:px-8">
        <div className="grid gap-5 md:grid-cols-3">
          {[
            ["Testimonials", "Trusted interfaces for patients, clinicians, hospital teams, and administrators."],
            ["Partner hospitals", "Designed to scale across government and private hospital networks."],
            ["Security", "Role-aware access, approval workflows, and protected health records."],
          ].map(([title, text]) => (
            <Card key={title} className="lift-card">
              <CardContent className="p-6">
                <h3 className="text-xl font-black tracking-tight">{title}</h3>
                <p className="mt-3 text-sm leading-6 text-muted-foreground">{text}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      <section id="contact" className="mx-auto max-w-7xl px-4 pb-20 lg:px-8">
        <div className="grid gap-6 lg:grid-cols-[0.8fr_1.2fr]">
          <div>
            <Badge>FAQ</Badge>
            <h2 className="mt-4 text-4xl font-black tracking-tight">Built for serious healthcare workflows.</h2>
          </div>
          <div className="grid gap-3">
            {faqs.map((faq) => (
              <details key={faq} className="group rounded-[18px] border border-white/80 bg-white/80 p-5 shadow-sm backdrop-blur">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-bold">
                  {faq}
                  <ChevronDown className="h-4 w-4 transition group-open:rotate-180" />
                </summary>
                <p className="mt-3 text-sm leading-6 text-muted-foreground">
                  Yes. The current implementation includes this workflow in the connected full-stack application.
                </p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <footer className="border-t border-white/70 bg-white/70">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-8 md:flex-row md:items-center md:justify-between lg:px-8">
          <div className="flex items-center gap-3">
            <div className="rounded-2xl bg-primary p-2 text-white">
              <HeartPulse className="h-4 w-4" />
            </div>
            <span className="font-black">Arogya 3.0</span>
          </div>
          <p className="text-sm text-muted-foreground">Premium digital healthcare platform for Tamil Nadu.</p>
        </div>
      </footer>
    </main>
  );
}
