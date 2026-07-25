from datetime import datetime

from ..extensions import db
from ..models import DoctorProfile, Hospital, PatientProfile, User
from ..utils.responses import require_fields

VALID_ROLES = {"patient", "doctor", "hospital", "admin"}


def parse_date(value):
    if not value:
        return None
    if hasattr(value, "isoformat"):
        return value
    return datetime.fromisoformat(value).date()


def create_user_with_profile(data):
    require_fields(data, ["email", "password", "full_name", "role"])

    role = str(data["role"]).lower()
    if role not in VALID_ROLES:
        raise ValueError(f"Role must be one of: {', '.join(sorted(VALID_ROLES))}")
    if len(data["password"]) < 8:
        raise ValueError("Password must contain at least 8 characters")
    if User.query.filter_by(email=data["email"].strip().lower()).first():
        raise ValueError("A user with this email already exists")

    approval_status = data.get("approval_status") or (
        "pending" if role == "doctor" else "approved"
    )
    is_active = bool(data.get("is_active", approval_status == "approved"))

    user = User(
        email=data["email"].strip().lower(),
        full_name=data["full_name"].strip(),
        role=role,
        phone=data.get("phone"),
        is_active=is_active,
        approval_status=approval_status,
        approval_notes=data.get("approval_notes"),
        license_document_url=data.get("license_document_url"),
    )
    user.set_password(data["password"])
    db.session.add(user)
    db.session.flush()

    if role == "patient":
        profile = PatientProfile(
            user_id=user.id,
            date_of_birth=parse_date(data.get("date_of_birth")),
            gender=data.get("gender"),
            blood_group=data.get("blood_group"),
            address=data.get("address"),
            district=data.get("district"),
            emergency_contact=data.get("emergency_contact"),
            insurance_id=data.get("insurance_id"),
            government_id=data.get("government_id"),
        )
        db.session.add(profile)

    if role == "doctor":
        require_fields(data, ["registration_number", "specialty"])
        profile = DoctorProfile(
            user_id=user.id,
            hospital_id=data.get("hospital_id"),
            registration_number=data["registration_number"].strip(),
            specialty=data["specialty"].strip(),
            qualification=data.get("qualification"),
            experience_years=int(data.get("experience_years") or 0),
            consultation_fee=data.get("consultation_fee") or 0,
            available_for_telemedicine=bool(data.get("available_for_telemedicine", True)),
            bio=data.get("bio"),
        )
        db.session.add(profile)

    if role == "hospital":
        require_fields(data, ["name", "registration_number", "district", "address"])
        hospital = Hospital(
            owner_id=user.id,
            name=data["name"].strip(),
            hospital_type=data.get("hospital_type", "General"),
            registration_number=data["registration_number"].strip(),
            district=data["district"].strip(),
            address=data["address"].strip(),
            phone=data.get("phone"),
            email=data.get("hospital_email", data["email"].strip().lower()),
            bed_capacity=int(data.get("bed_capacity") or 0),
            icu_beds=int(data.get("icu_beds") or 0),
            ambulance_count=int(data.get("ambulance_count") or 0),
            emergency_available=bool(data.get("emergency_available", True)),
            services=data.get("services") or [],
        )
        db.session.add(hospital)

    return user
