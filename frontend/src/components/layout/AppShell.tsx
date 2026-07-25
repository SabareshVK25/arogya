import {
  Activity,
  Ambulance,
  BarChart3,
  Bell,
  Bot,
  Building2,
  CalendarDays,
  ClipboardPlus,
  FileHeart,
  FlaskConical,
  HeartPulse,
  Home,
  LogOut,
  Menu,
  MessageSquare,
  Pill,
  Search,
  Settings,
  ShieldCheck,
  Users,
  X,
} from "lucide-react";
import { useState } from "react";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";

import { useAuth } from "../../context/AuthContext";
import { cn } from "../../lib/utils";
import type { Role } from "../../types";
import { Button } from "../ui/button";

const navItems = [
  { label: "Dashboard", href: "/", icon: Home },
  { label: "Appointments", href: "/appointments", icon: CalendarDays },
  { label: "Medical Records", href: "/records", icon: FileHeart },
  { label: "Prescriptions", href: "/prescriptions", icon: ClipboardPlus },
  { label: "Lab Reports", href: "/lab-reports", icon: FlaskConical },
  { label: "Pharmacy", href: "/pharmacy", icon: Pill },
  { label: "Emergency", href: "/emergency", icon: Ambulance },
  { label: "Health Schemes", href: "/schemes", icon: ShieldCheck },
  { label: "AI Assistant", href: "/assistant", icon: Bot },
  { label: "Health Tracker", href: "/tracker", icon: Activity },
  { label: "Notifications", href: "/notifications", icon: Bell },
  { label: "Analytics", href: "/analytics", icon: BarChart3 },
] satisfies Array<{ label: string; href: string; icon: typeof Home; roles?: Role[] }>;

const managementItems = [
  { label: "Hospitals", href: "/hospitals", icon: Building2, roles: ["hospital", "admin"] },
  { label: "Admin Users", href: "/admin/users", icon: Users, roles: ["admin"] },
] satisfies Array<{ label: string; href: string; icon: typeof Home; roles: Role[] }>;

function Navigation({ onNavigate }: { onNavigate?: () => void }) {
  const { role } = useAuth();
  const items = [
    ...navItems,
    ...managementItems.filter((item) => role && (item.roles as Role[]).includes(role)),
  ];

  return (
    <nav className="space-y-1.5">
      {items.map((item) => (
        <NavLink
          key={item.href}
          to={item.href}
          onClick={onNavigate}
          className={({ isActive }) =>
            cn(
              "group flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm font-semibold text-muted-foreground transition-all hover:bg-white/80 hover:text-foreground hover:shadow-sm",
              isActive &&
                "bg-primary text-primary-foreground shadow-[0_14px_34px_rgba(37,99,235,0.24)] hover:bg-primary hover:text-primary-foreground",
            )
          }
        >
          <item.icon className="h-4 w-4" />
          <span>{item.label}</span>
        </NavLink>
      ))}
    </nav>
  );
}

export function AppShell() {
  const [open, setOpen] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <div className="min-h-screen bg-background">
      <aside className="surface-grid fixed left-0 top-0 hidden h-screen w-72 border-r border-white/70 bg-[#f8fafc]/92 backdrop-blur-2xl lg:block">
        <div className="flex h-full flex-col">
          <div className="flex h-[4.5rem] items-center gap-3 border-b border-white/80 px-5 py-4">
            <div className="rounded-2xl bg-primary p-2.5 text-primary-foreground shadow-[0_14px_32px_rgba(37,99,235,0.24)]">
              <HeartPulse className="h-5 w-5" />
            </div>
            <div>
              <p className="font-black tracking-tight">Arogya 3.0</p>
              <p className="text-xs text-muted-foreground">Clinical operations network</p>
            </div>
          </div>
          <div className="flex-1 overflow-y-auto px-4 py-5">
            <Navigation />
          </div>
          <div className="border-t border-white/80 p-4">
            <div className="rounded-[18px] border border-white/80 bg-white/75 p-3 shadow-sm backdrop-blur">
              <p className="truncate text-sm font-semibold">{user?.full_name}</p>
              <div className="mt-2 flex items-center justify-between gap-2">
                <p className="truncate text-xs capitalize text-muted-foreground">{user?.role}</p>
                <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700">
                  Online
                </span>
              </div>
            </div>
          </div>
        </div>
      </aside>

      <div className="lg:pl-72">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-white/70 bg-white/82 px-4 backdrop-blur-2xl lg:px-8">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="icon" className="lg:hidden" onClick={() => setOpen(true)}>
              <Menu className="h-5 w-5" />
            </Button>
            <div>
              <p className="text-sm font-black tracking-tight">Arogya 3.0</p>
              <p className="text-xs text-muted-foreground">Live care coordination</p>
            </div>
          </div>
          <div className="hidden min-w-0 flex-1 justify-center px-8 md:flex">
            <label className="flex h-10 w-full max-w-md items-center gap-2 rounded-2xl border border-white/80 bg-white/76 px-3 text-sm text-muted-foreground shadow-sm">
              <Search className="h-4 w-4" />
              <input
                className="min-w-0 flex-1 bg-transparent outline-none placeholder:text-muted-foreground"
                placeholder="Search patients, records, appointments"
                aria-label="Search"
              />
            </label>
          </div>
          <div className="flex items-center gap-2">
            <Button asChild variant="ghost" size="icon" aria-label="Messages">
              <Link to="/notifications">
                <MessageSquare className="h-4 w-4" />
              </Link>
            </Button>
            <Button asChild variant="ghost" size="icon" aria-label="Settings">
              <Link to="/analytics">
                <Settings className="h-4 w-4" />
              </Link>
            </Button>
            <div className="hidden rounded-full border border-white/80 bg-white/70 px-3 py-2 text-xs font-semibold text-muted-foreground shadow-sm sm:block">
              Secure session
            </div>
            <Button variant="outline" size="sm" onClick={handleLogout}>
              <LogOut className="h-4 w-4" />
              Sign out
            </Button>
          </div>
        </header>

        <main className="medical-band min-h-[calc(100vh-4rem)] p-4 lg:p-8">
          <div className="page-enter mx-auto max-w-7xl">
            <Outlet />
          </div>
        </main>
      </div>

      <Button
        asChild
        className="fixed bottom-5 right-5 z-30 h-14 rounded-full px-5 shadow-[0_20px_50px_rgba(37,99,235,0.32)]"
      >
        <Link to="/assistant" aria-label="Open AI assistant">
          <Bot className="h-5 w-5" />
          <span className="hidden sm:inline">AI Assistant</span>
        </Link>
      </Button>

      {open ? (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button
            className="absolute inset-0 bg-black/30"
            aria-label="Close navigation"
            onClick={() => setOpen(false)}
          />
          <div className="surface-grid relative h-full w-80 max-w-[85vw] bg-[#f7fbfa] shadow-medical">
            <div className="flex h-16 items-center justify-between border-b border-white/80 px-4">
              <div className="flex items-center gap-3">
                <div className="rounded-2xl bg-primary p-2 text-primary-foreground">
                  <HeartPulse className="h-5 w-5" />
                </div>
                <span className="font-black">Arogya 3.0</span>
              </div>
              <Button variant="ghost" size="icon" onClick={() => setOpen(false)}>
                <X className="h-5 w-5" />
              </Button>
            </div>
            <div className="h-[calc(100%-4rem)] overflow-y-auto p-4">
              <Navigation onNavigate={() => setOpen(false)} />
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
