import type { ReactNode } from "react";
import { Navigate, Route, Routes } from "react-router-dom";

import { LoadingState } from "./components/common/LoadingState";
import { AppShell } from "./components/layout/AppShell";
import { useAuth } from "./context/AuthContext";
import { AdminUsersPage } from "./pages/AdminUsersPage";
import { AnalyticsPage } from "./pages/AnalyticsPage";
import { AppointmentsPage } from "./pages/AppointmentsPage";
import { AssistantPage } from "./pages/AssistantPage";
import { DashboardPage } from "./pages/DashboardPage";
import { EmergencyPage } from "./pages/EmergencyPage";
import { HealthTrackerPage } from "./pages/HealthTrackerPage";
import { HospitalsPage } from "./pages/HospitalsPage";
import { LabReportsPage } from "./pages/LabReportsPage";
import { LandingPage } from "./pages/LandingPage";
import { LoginPage } from "./pages/LoginPage";
import { MedicalRecordsPage } from "./pages/MedicalRecordsPage";
import { NotificationsPage } from "./pages/NotificationsPage";
import { PharmacyPage } from "./pages/PharmacyPage";
import { PrescriptionsPage } from "./pages/PrescriptionsPage";
import { RegisterPage } from "./pages/RegisterPage";
import { SchemesPage } from "./pages/SchemesPage";

function RequireAuth({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <LoadingState label="Opening Arogya Tamil Nadu" />;
  if (!user) return <Navigate to="/login" replace />;
  return children;
}

function GuestOnly({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <LoadingState label="Checking session" />;
  if (user) return <Navigate to="/" replace />;
  return children;
}

export default function App() {
  return (
    <Routes>
      <Route path="/home" element={<LandingPage />} />
      <Route
        path="/login"
        element={
          <GuestOnly>
            <LoginPage />
          </GuestOnly>
        }
      />
      <Route
        path="/register"
        element={
          <GuestOnly>
            <RegisterPage />
          </GuestOnly>
        }
      />
      <Route
        path="/"
        element={
          <RequireAuth>
            <AppShell />
          </RequireAuth>
        }
      >
        <Route index element={<DashboardPage />} />
        <Route path="appointments" element={<AppointmentsPage />} />
        <Route path="records" element={<MedicalRecordsPage />} />
        <Route path="prescriptions" element={<PrescriptionsPage />} />
        <Route path="lab-reports" element={<LabReportsPage />} />
        <Route path="pharmacy" element={<PharmacyPage />} />
        <Route path="emergency" element={<EmergencyPage />} />
        <Route path="schemes" element={<SchemesPage />} />
        <Route path="assistant" element={<AssistantPage />} />
        <Route path="tracker" element={<HealthTrackerPage />} />
        <Route path="notifications" element={<NotificationsPage />} />
        <Route path="analytics" element={<AnalyticsPage />} />
        <Route path="hospitals" element={<HospitalsPage />} />
        <Route path="admin/users" element={<AdminUsersPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
