from datetime import date, datetime
from decimal import Decimal

from werkzeug.security import check_password_hash, generate_password_hash

from .extensions import db


def serialize_value(value):
    if isinstance(value, (datetime, date)):
        return value.isoformat()
    if isinstance(value, Decimal):
        return float(value)
    return value


class TimestampMixin:
    created_at = db.Column(db.DateTime, default=datetime.utcnow, nullable=False)
    updated_at = db.Column(
        db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False
    )


class SerializableMixin:
    def to_dict(self):
        return {
            column.name: serialize_value(getattr(self, column.name))
            for column in self.__table__.columns
        }


class User(db.Model, TimestampMixin, SerializableMixin):
    __tablename__ = "users"

    id = db.Column(db.Integer, primary_key=True)
    email = db.Column(db.String(255), unique=True, nullable=False, index=True)
    password_hash = db.Column(db.String(255), nullable=False)
    full_name = db.Column(db.String(160), nullable=False)
    role = db.Column(db.String(30), nullable=False, index=True)
    phone = db.Column(db.String(30))
    is_active = db.Column(db.Boolean, default=True, nullable=False)
    approval_status = db.Column(db.String(30), default="approved", nullable=False, index=True)
    approval_notes = db.Column(db.Text)
    license_document_url = db.Column(db.String(500))
    reviewed_by_id = db.Column(db.Integer, db.ForeignKey("users.id"))
    reviewed_at = db.Column(db.DateTime)
    last_login_at = db.Column(db.DateTime)

    patient_profile = db.relationship(
        "PatientProfile", back_populates="user", uselist=False, cascade="all, delete-orphan"
    )
    doctor_profile = db.relationship(
        "DoctorProfile", back_populates="user", uselist=False, cascade="all, delete-orphan"
    )
    owned_hospitals = db.relationship("Hospital", back_populates="owner")
    notifications = db.relationship("Notification", back_populates="user")
    reviewed_by = db.relationship("User", remote_side=[id])

    def set_password(self, password):
        self.password_hash = generate_password_hash(password)

    def check_password(self, password):
        return check_password_hash(self.password_hash, password)

    def public_dict(self):
        data = self.to_dict()
        data.pop("password_hash", None)
        if self.patient_profile:
            data["patient_profile"] = self.patient_profile.to_dict()
        if self.doctor_profile:
            data["doctor_profile"] = self.doctor_profile.to_dict()
        if self.owned_hospitals:
            data["owned_hospitals"] = [hospital.to_dict() for hospital in self.owned_hospitals]
        return data


class PatientProfile(db.Model, TimestampMixin, SerializableMixin):
    __tablename__ = "patient_profiles"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), unique=True, nullable=False)
    date_of_birth = db.Column(db.Date)
    gender = db.Column(db.String(40))
    blood_group = db.Column(db.String(10))
    address = db.Column(db.Text)
    district = db.Column(db.String(80), index=True)
    emergency_contact = db.Column(db.String(30))
    insurance_id = db.Column(db.String(80))
    government_id = db.Column(db.String(80))

    user = db.relationship("User", back_populates="patient_profile")
    appointments = db.relationship("Appointment", back_populates="patient")
    medical_records = db.relationship("MedicalRecord", back_populates="patient")
    prescriptions = db.relationship("Prescription", back_populates="patient")
    lab_reports = db.relationship("LabReport", back_populates="patient")
    health_metrics = db.relationship("HealthMetric", back_populates="patient")

    def to_dict(self):
        data = super().to_dict()
        data["user"] = {
            "id": self.user.id,
            "full_name": self.user.full_name,
            "email": self.user.email,
            "phone": self.user.phone,
        }
        return data


class DoctorProfile(db.Model, TimestampMixin, SerializableMixin):
    __tablename__ = "doctor_profiles"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), unique=True, nullable=False)
    hospital_id = db.Column(db.Integer, db.ForeignKey("hospitals.id"))
    registration_number = db.Column(db.String(120), unique=True, nullable=False)
    specialty = db.Column(db.String(120), nullable=False, index=True)
    qualification = db.Column(db.String(160))
    experience_years = db.Column(db.Integer, default=0)
    consultation_fee = db.Column(db.Numeric(10, 2), default=0)
    available_for_telemedicine = db.Column(db.Boolean, default=True, nullable=False)
    bio = db.Column(db.Text)

    user = db.relationship("User", back_populates="doctor_profile")
    hospital = db.relationship("Hospital", back_populates="doctors")
    appointments = db.relationship("Appointment", back_populates="doctor")

    def to_dict(self):
        data = super().to_dict()
        data["user"] = {
            "id": self.user.id,
            "full_name": self.user.full_name,
            "email": self.user.email,
            "phone": self.user.phone,
        }
        if self.hospital:
            data["hospital"] = {"id": self.hospital.id, "name": self.hospital.name}
        return data


class Hospital(db.Model, TimestampMixin, SerializableMixin):
    __tablename__ = "hospitals"

    id = db.Column(db.Integer, primary_key=True)
    owner_id = db.Column(db.Integer, db.ForeignKey("users.id"))
    name = db.Column(db.String(180), nullable=False, index=True)
    hospital_type = db.Column(db.String(80), default="General")
    registration_number = db.Column(db.String(120), unique=True, nullable=False)
    district = db.Column(db.String(80), nullable=False, index=True)
    address = db.Column(db.Text, nullable=False)
    phone = db.Column(db.String(30))
    email = db.Column(db.String(255))
    bed_capacity = db.Column(db.Integer, default=0)
    icu_beds = db.Column(db.Integer, default=0)
    ambulance_count = db.Column(db.Integer, default=0)
    emergency_available = db.Column(db.Boolean, default=True, nullable=False)
    services = db.Column(db.JSON, default=list)

    owner = db.relationship("User", back_populates="owned_hospitals")
    doctors = db.relationship("DoctorProfile", back_populates="hospital")


class Appointment(db.Model, TimestampMixin, SerializableMixin):
    __tablename__ = "appointments"

    id = db.Column(db.Integer, primary_key=True)
    patient_id = db.Column(db.Integer, db.ForeignKey("patient_profiles.id"), nullable=False)
    doctor_id = db.Column(db.Integer, db.ForeignKey("doctor_profiles.id"), nullable=False)
    hospital_id = db.Column(db.Integer, db.ForeignKey("hospitals.id"))
    scheduled_at = db.Column(db.DateTime, nullable=False, index=True)
    reason = db.Column(db.String(255), nullable=False)
    symptoms = db.Column(db.Text)
    status = db.Column(db.String(40), default="requested", nullable=False, index=True)
    mode = db.Column(db.String(40), default="in_person", nullable=False)
    notes = db.Column(db.Text)
    fee = db.Column(db.Numeric(10, 2), default=0)
    payment_status = db.Column(db.String(40), default="unpaid", nullable=False, index=True)
    payment_reference = db.Column(db.String(120))
    cancellation_reason = db.Column(db.Text)
    reschedule_reason = db.Column(db.Text)
    checked_in_at = db.Column(db.DateTime)
    completed_at = db.Column(db.DateTime)

    patient = db.relationship("PatientProfile", back_populates="appointments")
    doctor = db.relationship("DoctorProfile", back_populates="appointments")
    hospital = db.relationship("Hospital")

    def to_dict(self):
        data = super().to_dict()
        data["patient"] = {
            "id": self.patient.id,
            "name": self.patient.user.full_name,
            "phone": self.patient.user.phone,
        }
        data["doctor"] = {
            "id": self.doctor.id,
            "name": self.doctor.user.full_name,
            "specialty": self.doctor.specialty,
        }
        if self.hospital:
            data["hospital"] = {"id": self.hospital.id, "name": self.hospital.name}
        return data


class MedicalRecord(db.Model, TimestampMixin, SerializableMixin):
    __tablename__ = "medical_records"

    id = db.Column(db.Integer, primary_key=True)
    patient_id = db.Column(db.Integer, db.ForeignKey("patient_profiles.id"), nullable=False)
    doctor_id = db.Column(db.Integer, db.ForeignKey("doctor_profiles.id"))
    hospital_id = db.Column(db.Integer, db.ForeignKey("hospitals.id"))
    appointment_id = db.Column(db.Integer, db.ForeignKey("appointments.id"))
    title = db.Column(db.String(180), nullable=False)
    diagnosis = db.Column(db.Text, nullable=False)
    treatment_plan = db.Column(db.Text)
    allergies = db.Column(db.Text)
    vitals = db.Column(db.JSON, default=dict)
    attachments = db.Column(db.JSON, default=list)
    recorded_at = db.Column(db.DateTime, default=datetime.utcnow, nullable=False)

    patient = db.relationship("PatientProfile", back_populates="medical_records")
    doctor = db.relationship("DoctorProfile")
    hospital = db.relationship("Hospital")
    appointment = db.relationship("Appointment")

    def to_dict(self):
        data = super().to_dict()
        data["patient_name"] = self.patient.user.full_name
        data["doctor_name"] = self.doctor.user.full_name if self.doctor else None
        return data


class Prescription(db.Model, TimestampMixin, SerializableMixin):
    __tablename__ = "prescriptions"

    id = db.Column(db.Integer, primary_key=True)
    patient_id = db.Column(db.Integer, db.ForeignKey("patient_profiles.id"), nullable=False)
    doctor_id = db.Column(db.Integer, db.ForeignKey("doctor_profiles.id"), nullable=False)
    appointment_id = db.Column(db.Integer, db.ForeignKey("appointments.id"))
    medical_record_id = db.Column(db.Integer, db.ForeignKey("medical_records.id"))
    medications = db.Column(db.JSON, default=list, nullable=False)
    instructions = db.Column(db.Text)
    valid_until = db.Column(db.Date)
    status = db.Column(db.String(40), default="active", nullable=False)

    patient = db.relationship("PatientProfile", back_populates="prescriptions")
    doctor = db.relationship("DoctorProfile")
    appointment = db.relationship("Appointment")
    medical_record = db.relationship("MedicalRecord")

    def to_dict(self):
        data = super().to_dict()
        data["patient_name"] = self.patient.user.full_name
        data["doctor_name"] = self.doctor.user.full_name
        return data


class LabReport(db.Model, TimestampMixin, SerializableMixin):
    __tablename__ = "lab_reports"

    id = db.Column(db.Integer, primary_key=True)
    patient_id = db.Column(db.Integer, db.ForeignKey("patient_profiles.id"), nullable=False)
    doctor_id = db.Column(db.Integer, db.ForeignKey("doctor_profiles.id"))
    hospital_id = db.Column(db.Integer, db.ForeignKey("hospitals.id"))
    appointment_id = db.Column(db.Integer, db.ForeignKey("appointments.id"))
    test_name = db.Column(db.String(180), nullable=False)
    result_summary = db.Column(db.Text)
    result_values = db.Column(db.JSON, default=dict)
    report_url = db.Column(db.String(500))
    status = db.Column(db.String(40), default="ordered", nullable=False)
    collected_at = db.Column(db.DateTime)
    reported_at = db.Column(db.DateTime)

    patient = db.relationship("PatientProfile", back_populates="lab_reports")
    doctor = db.relationship("DoctorProfile")
    hospital = db.relationship("Hospital")
    appointment = db.relationship("Appointment")

    def to_dict(self):
        data = super().to_dict()
        data["patient_name"] = self.patient.user.full_name
        data["doctor_name"] = self.doctor.user.full_name if self.doctor else None
        return data


class PharmacyItem(db.Model, TimestampMixin, SerializableMixin):
    __tablename__ = "pharmacy_items"

    id = db.Column(db.Integer, primary_key=True)
    hospital_id = db.Column(db.Integer, db.ForeignKey("hospitals.id"))
    name = db.Column(db.String(180), nullable=False, index=True)
    generic_name = db.Column(db.String(180))
    category = db.Column(db.String(80), index=True)
    stock = db.Column(db.Integer, default=0, nullable=False)
    price = db.Column(db.Numeric(10, 2), default=0, nullable=False)
    requires_prescription = db.Column(db.Boolean, default=False, nullable=False)

    hospital = db.relationship("Hospital")


class PharmacyOrder(db.Model, TimestampMixin, SerializableMixin):
    __tablename__ = "pharmacy_orders"

    id = db.Column(db.Integer, primary_key=True)
    patient_id = db.Column(db.Integer, db.ForeignKey("patient_profiles.id"), nullable=False)
    prescription_id = db.Column(db.Integer, db.ForeignKey("prescriptions.id"))
    status = db.Column(db.String(40), default="placed", nullable=False, index=True)
    total_amount = db.Column(db.Numeric(10, 2), default=0, nullable=False)
    delivery_address = db.Column(db.Text, nullable=False)
    items = db.Column(db.JSON, default=list, nullable=False)

    patient = db.relationship("PatientProfile")
    prescription = db.relationship("Prescription")

    def to_dict(self):
        data = super().to_dict()
        data["patient_name"] = self.patient.user.full_name
        return data


class EmergencyRequest(db.Model, TimestampMixin, SerializableMixin):
    __tablename__ = "emergency_requests"

    id = db.Column(db.Integer, primary_key=True)
    patient_id = db.Column(db.Integer, db.ForeignKey("patient_profiles.id"))
    name = db.Column(db.String(160), nullable=False)
    phone = db.Column(db.String(30), nullable=False)
    location = db.Column(db.String(255), nullable=False)
    latitude = db.Column(db.Float)
    longitude = db.Column(db.Float)
    emergency_type = db.Column(db.String(120), nullable=False)
    severity = db.Column(db.String(40), default="high", nullable=False)
    status = db.Column(db.String(40), default="open", nullable=False, index=True)
    assigned_hospital_id = db.Column(db.Integer, db.ForeignKey("hospitals.id"))
    ambulance_dispatched = db.Column(db.Boolean, default=False, nullable=False)
    notes = db.Column(db.Text)

    patient = db.relationship("PatientProfile")
    assigned_hospital = db.relationship("Hospital")


class HealthScheme(db.Model, TimestampMixin, SerializableMixin):
    __tablename__ = "health_schemes"

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(180), nullable=False, unique=True)
    description = db.Column(db.Text, nullable=False)
    eligibility = db.Column(db.Text, nullable=False)
    benefits = db.Column(db.Text, nullable=False)
    application_url = db.Column(db.String(500))
    district = db.Column(db.String(80), index=True)
    state_sponsored = db.Column(db.Boolean, default=True, nullable=False)
    is_active = db.Column(db.Boolean, default=True, nullable=False)


class SchemeEnrollment(db.Model, TimestampMixin, SerializableMixin):
    __tablename__ = "scheme_enrollments"

    id = db.Column(db.Integer, primary_key=True)
    patient_id = db.Column(db.Integer, db.ForeignKey("patient_profiles.id"), nullable=False)
    scheme_id = db.Column(db.Integer, db.ForeignKey("health_schemes.id"), nullable=False)
    status = db.Column(db.String(40), default="submitted", nullable=False)
    application_number = db.Column(db.String(80), unique=True)
    notes = db.Column(db.Text)

    patient = db.relationship("PatientProfile")
    scheme = db.relationship("HealthScheme")

    def to_dict(self):
        data = super().to_dict()
        data["scheme"] = self.scheme.to_dict()
        data["patient_name"] = self.patient.user.full_name
        return data


class HealthMetric(db.Model, TimestampMixin, SerializableMixin):
    __tablename__ = "health_metrics"

    id = db.Column(db.Integer, primary_key=True)
    patient_id = db.Column(db.Integer, db.ForeignKey("patient_profiles.id"), nullable=False)
    metric_type = db.Column(db.String(80), nullable=False, index=True)
    value = db.Column(db.Float, nullable=False)
    unit = db.Column(db.String(40), nullable=False)
    measured_at = db.Column(db.DateTime, default=datetime.utcnow, nullable=False, index=True)
    notes = db.Column(db.Text)

    patient = db.relationship("PatientProfile", back_populates="health_metrics")


class Notification(db.Model, TimestampMixin, SerializableMixin):
    __tablename__ = "notifications"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    title = db.Column(db.String(180), nullable=False)
    message = db.Column(db.Text, nullable=False)
    category = db.Column(db.String(80), default="general", nullable=False)
    is_read = db.Column(db.Boolean, default=False, nullable=False)

    user = db.relationship("User", back_populates="notifications")


class AiConversation(db.Model, TimestampMixin, SerializableMixin):
    __tablename__ = "ai_conversations"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    message = db.Column(db.Text, nullable=False)
    response = db.Column(db.Text, nullable=False)
    risk_level = db.Column(db.String(40), default="low", nullable=False)
    topics = db.Column(db.JSON, default=list)

    user = db.relationship("User")
