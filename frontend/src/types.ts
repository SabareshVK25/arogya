export type Role = "patient" | "doctor" | "hospital" | "admin";

export interface ApiEnvelope<T> {
  data: T;
  message?: string;
  meta?: Record<string, unknown>;
  timestamp: string;
}

export interface User {
  id: number;
  email: string;
  full_name: string;
  role: Role;
  phone?: string;
  is_active: boolean;
  approval_status?: "approved" | "pending" | "rejected";
  approval_notes?: string;
  license_document_url?: string;
  reviewed_by_id?: number;
  reviewed_at?: string;
  patient_profile?: PatientProfile;
  doctor_profile?: DoctorProfile;
  owned_hospitals?: Hospital[];
}

export interface PatientProfile {
  id: number;
  user_id: number;
  user?: Pick<User, "id" | "email" | "full_name" | "phone">;
  date_of_birth?: string;
  gender?: string;
  blood_group?: string;
  address?: string;
  district?: string;
  emergency_contact?: string;
}

export interface DoctorProfile {
  id: number;
  user_id: number;
  user?: Pick<User, "id" | "email" | "full_name" | "phone">;
  hospital_id?: number;
  hospital?: Pick<Hospital, "id" | "name">;
  registration_number: string;
  specialty: string;
  qualification?: string;
  experience_years?: number;
  consultation_fee?: number;
  available_for_telemedicine?: boolean;
  bio?: string;
}

export interface Hospital {
  id: number;
  owner_id?: number;
  name: string;
  hospital_type?: string;
  registration_number: string;
  district: string;
  address: string;
  phone?: string;
  email?: string;
  bed_capacity?: number;
  icu_beds?: number;
  ambulance_count?: number;
  emergency_available?: boolean;
  services?: string[];
}

export interface Appointment {
  id: number;
  patient_id: number;
  doctor_id: number;
  hospital_id?: number;
  scheduled_at: string;
  reason: string;
  symptoms?: string;
  status: string;
  mode: string;
  notes?: string;
  fee?: number;
  payment_status?: string;
  payment_reference?: string;
  cancellation_reason?: string;
  reschedule_reason?: string;
  checked_in_at?: string;
  completed_at?: string;
  patient?: { id: number; name: string; phone?: string };
  doctor?: { id: number; name: string; specialty?: string };
  hospital?: { id: number; name: string };
}

export interface MedicalRecord {
  id: number;
  patient_id: number;
  title: string;
  diagnosis: string;
  treatment_plan?: string;
  allergies?: string;
  recorded_at?: string;
  patient_name?: string;
  doctor_name?: string;
  vitals?: Record<string, string | number>;
}

export interface Prescription {
  id: number;
  patient_id: number;
  doctor_id: number;
  medications: Array<Record<string, string | number>>;
  instructions?: string;
  valid_until?: string;
  status: string;
  patient_name?: string;
  doctor_name?: string;
}

export interface LabReport {
  id: number;
  patient_id: number;
  test_name: string;
  result_summary?: string;
  result_values?: Record<string, string | number>;
  report_url?: string;
  status: string;
  patient_name?: string;
  doctor_name?: string;
}

export interface PharmacyItem {
  id: number;
  hospital_id?: number;
  name: string;
  generic_name?: string;
  category?: string;
  stock: number;
  price: number;
  requires_prescription: boolean;
}

export interface PharmacyOrder {
  id: number;
  patient_id: number;
  status: string;
  total_amount: number;
  delivery_address: string;
  items: Array<Record<string, string | number>>;
  patient_name?: string;
}

export interface EmergencyRequest {
  id: number;
  name: string;
  phone: string;
  location: string;
  emergency_type: string;
  severity: string;
  status: string;
  ambulance_dispatched: boolean;
}

export interface HealthScheme {
  id: number;
  name: string;
  description: string;
  eligibility: string;
  benefits: string;
  application_url?: string;
  district?: string;
}

export interface HealthMetric {
  id: number;
  patient_id: number;
  metric_type: string;
  value: number;
  unit: string;
  measured_at: string;
  notes?: string;
}

export interface NotificationItem {
  id: number;
  title: string;
  message: string;
  category: string;
  is_read: boolean;
  created_at: string;
}

export interface AiConversation {
  id: number;
  message: string;
  response: string;
  risk_level: string;
  topics: string[];
  created_at: string;
}

export type AnalyticsPayload = Record<string, unknown>;
