from datetime import datetime, timedelta

from ..extensions import db
from ..models import (
    Appointment,
    DoctorProfile,
    HealthMetric,
    HealthScheme,
    Hospital,
    Notification,
    PatientProfile,
    PharmacyItem,
    User,
)
from .users import create_user_with_profile


def get_or_create_user(payload):
    existing = User.query.filter_by(email=payload["email"].strip().lower()).first()
    if existing:
        existing.full_name = payload["full_name"]
        existing.phone = payload.get("phone")
        existing.role = payload["role"]
        existing.approval_status = payload.get("approval_status", "approved")
        existing.is_active = payload.get("is_active", existing.approval_status == "approved")
        existing.set_password(payload["password"])
        return existing
    return create_user_with_profile(payload)


def ensure_hospital_profile(user, payload):
    hospital = Hospital.query.filter_by(registration_number=payload["registration_number"].strip()).first()
    if not hospital:
        hospital = Hospital(owner_id=user.id, registration_number=payload["registration_number"].strip())
        db.session.add(hospital)
    hospital.owner_id = user.id
    hospital.name = payload["name"].strip()
    hospital.hospital_type = payload.get("hospital_type", "General")
    hospital.district = payload["district"].strip()
    hospital.address = payload["address"].strip()
    hospital.phone = payload.get("phone")
    hospital.email = payload.get("hospital_email", payload["email"].strip().lower())
    hospital.bed_capacity = int(payload.get("bed_capacity") or 0)
    hospital.icu_beds = int(payload.get("icu_beds") or 0)
    hospital.ambulance_count = int(payload.get("ambulance_count") or 0)
    hospital.emergency_available = bool(payload.get("emergency_available", True))
    hospital.services = payload.get("services") or []
    db.session.flush()
    return hospital


def ensure_doctor_profile(user, payload):
    profile = user.doctor_profile or DoctorProfile.query.filter_by(
        registration_number=payload["registration_number"].strip()
    ).first()
    if not profile:
        profile = DoctorProfile(user_id=user.id, registration_number=payload["registration_number"].strip())
        db.session.add(profile)
    profile.user_id = user.id
    profile.hospital_id = payload.get("hospital_id")
    profile.registration_number = payload["registration_number"].strip()
    profile.specialty = payload["specialty"].strip()
    profile.qualification = payload.get("qualification")
    profile.experience_years = int(payload.get("experience_years") or 0)
    profile.consultation_fee = payload.get("consultation_fee") or 0
    profile.available_for_telemedicine = bool(payload.get("available_for_telemedicine", True))
    profile.bio = payload.get("bio")
    db.session.flush()
    return profile


def ensure_patient_profile(user, payload):
    profile = user.patient_profile
    if not profile:
        profile = PatientProfile(user_id=user.id)
        db.session.add(profile)
    profile.date_of_birth = payload.get("date_of_birth")
    profile.gender = payload.get("gender")
    profile.blood_group = payload.get("blood_group")
    profile.address = payload.get("address")
    profile.district = payload.get("district")
    profile.emergency_contact = payload.get("emergency_contact")
    profile.insurance_id = payload.get("insurance_id")
    profile.government_id = payload.get("government_id")
    db.session.flush()
    return profile


def get_or_create_scheme():
    scheme = HealthScheme.query.filter_by(
        name="Chief Minister Comprehensive Health Insurance Scheme"
    ).first()
    if not scheme:
        scheme = HealthScheme(name="Chief Minister Comprehensive Health Insurance Scheme")
        db.session.add(scheme)
    scheme.description = "Cashless care support for eligible families in Tamil Nadu."
    scheme.eligibility = "Resident families meeting income and government eligibility norms."
    scheme.benefits = "Hospitalization coverage for approved procedures across empanelled hospitals."
    scheme.application_url = "https://www.cmchistn.com"
    scheme.state_sponsored = True
    scheme.is_active = True
    return scheme


def seed_demo_data():
    admin = User.query.filter_by(email="sabareshvk2507@gmail.com").first()
    if not admin:
        admin = create_user_with_profile(
            {
                "email": "sabareshvk2507@gmail.com",
                "password": "sabareshvk@25",
                "full_name": "Sabaresh VK",
                "role": "admin",
                "phone": "04440000000",
            }
        )
    else:
        admin.full_name = "Sabaresh VK"
        admin.role = "admin"
        admin.phone = "04440000000"
        admin.is_active = True
        admin.approval_status = "approved"
        admin.set_password("sabareshvk@25")

    hospital_owner = get_or_create_user(
        {
            "email": "madurai.general@arogya.tn.gov.in",
            "password": "Hospital@12345",
            "full_name": "Madurai General Operations",
            "role": "hospital",
            "approval_status": "approved",
            "phone": "04524000000",
            "name": "Madurai Government General Hospital",
            "registration_number": "TN-HOSP-0001",
            "district": "Madurai",
            "address": "Panagal Road, Madurai",
            "bed_capacity": 900,
            "icu_beds": 75,
            "ambulance_count": 12,
            "services": ["Emergency", "Cardiology", "Maternal Care", "Diagnostics"],
        }
    )
    hospital = ensure_hospital_profile(
        hospital_owner,
        {
            "email": "madurai.general@arogya.tn.gov.in",
            "phone": "04524000000",
            "name": "Madurai Government General Hospital",
            "registration_number": "TN-HOSP-0001",
            "district": "Madurai",
            "address": "Panagal Road, Madurai",
            "bed_capacity": 900,
            "icu_beds": 75,
            "ambulance_count": 12,
            "services": ["Emergency", "Cardiology", "Maternal Care", "Diagnostics"],
        },
    )
    doctor_user = get_or_create_user(
        {
            "email": "dr.meena@arogya.tn.gov.in",
            "password": "Doctor@12345",
            "full_name": "Dr. Meena Raman",
            "role": "doctor",
            "approval_status": "approved",
            "is_active": True,
            "phone": "9000000001",
            "registration_number": "TNMC-245678",
            "specialty": "General Medicine",
            "qualification": "MBBS, MD",
            "experience_years": 12,
            "consultation_fee": 150,
            "hospital_id": hospital.id,
            "bio": "Primary care physician focused on chronic care and preventive health.",
        }
    )
    ensure_doctor_profile(
        doctor_user,
        {
            "registration_number": "TNMC-245678",
            "specialty": "General Medicine",
            "qualification": "MBBS, MD",
            "experience_years": 12,
            "consultation_fee": 150,
            "hospital_id": hospital.id,
            "bio": "Primary care physician focused on chronic care and preventive health.",
        },
    )
    patient_user = get_or_create_user(
        {
            "email": "patient@example.com",
            "password": "Patient@12345",
            "full_name": "Kavin Raj",
            "role": "patient",
            "approval_status": "approved",
            "phone": "9000000002",
            "gender": "Male",
            "blood_group": "O+",
            "district": "Madurai",
            "address": "Anna Nagar, Madurai",
            "emergency_contact": "9000000003",
        }
    )
    ensure_patient_profile(
        patient_user,
        {
            "gender": "Male",
            "blood_group": "O+",
            "district": "Madurai",
            "address": "Anna Nagar, Madurai",
            "emergency_contact": "9000000003",
        },
    )
    get_or_create_scheme()
    if not PharmacyItem.query.filter_by(name="Paracetamol 500mg", hospital_id=hospital.id).first():
        db.session.add(
            PharmacyItem(
                hospital_id=hospital.id,
                name="Paracetamol 500mg",
                generic_name="Acetaminophen",
                category="Analgesic",
                stock=500,
                price=2.5,
                requires_prescription=False,
            )
        )
    if not Appointment.query.filter_by(
        patient_id=patient_user.patient_profile.id,
        doctor_id=doctor_user.doctor_profile.id,
        reason="Follow-up consultation",
    ).first():
        db.session.add(
            Appointment(
                patient_id=patient_user.patient_profile.id,
                doctor_id=doctor_user.doctor_profile.id,
                hospital_id=hospital.id,
                scheduled_at=datetime.utcnow() + timedelta(days=1),
                reason="Follow-up consultation",
                symptoms="Fever and fatigue",
                status="confirmed",
                mode="in_person",
                fee=150,
            )
        )
    if not HealthMetric.query.filter_by(
        patient_id=patient_user.patient_profile.id,
        metric_type="blood_pressure_systolic",
    ).first():
        db.session.add(
            HealthMetric(
                patient_id=patient_user.patient_profile.id,
                metric_type="blood_pressure_systolic",
                value=122,
                unit="mmHg",
            )
        )
    if not Notification.query.filter_by(
        user_id=patient_user.id,
        title="Appointment confirmed",
    ).first():
        db.session.add(
            Notification(
                user_id=patient_user.id,
                title="Appointment confirmed",
                message="Your appointment with Dr. Meena Raman is confirmed.",
                category="appointment",
            )
        )
    db.session.commit()
