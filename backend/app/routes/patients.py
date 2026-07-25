from flask import Blueprint, abort, request
from flask_jwt_extended import jwt_required

from ..extensions import db
from ..models import Appointment, PatientProfile, User
from ..services.permissions import can_access_patient, current_user, role_required
from ..services.users import create_user_with_profile, parse_date
from ..utils.responses import json_payload, success

bp = Blueprint("patients", __name__)


def scoped_patients(user):
    query = PatientProfile.query.join(User).filter(User.is_active.is_(True))
    if user.role == "admin":
        return query
    if user.role == "patient":
        return query.filter(PatientProfile.user_id == user.id)
    if user.role == "doctor" and user.doctor_profile:
        patient_ids = [
            row[0]
            for row in db.session.query(Appointment.patient_id)
            .filter(Appointment.doctor_id == user.doctor_profile.id)
            .distinct()
        ]
        return query.filter(PatientProfile.id.in_(patient_ids or [0]))
    return query.filter(False)


@bp.get("")
@jwt_required()
def list_patients():
    user = current_user()
    query = scoped_patients(user)
    district = request.args.get("district")
    search = request.args.get("search")
    if district:
        query = query.filter(PatientProfile.district == district)
    if search:
        query = query.join(User).filter(User.full_name.ilike(f"%{search}%"))
    return success([patient.to_dict() for patient in query.order_by(PatientProfile.created_at.desc()).all()])


@bp.post("")
@role_required("admin")
def create_patient():
    data = json_payload()
    data["role"] = "patient"
    user = create_user_with_profile(data)
    db.session.commit()
    return success(user.patient_profile.to_dict(), "Patient created", 201)


@bp.get("/<int:patient_id>")
@jwt_required()
def get_patient(patient_id):
    user = current_user()
    patient = db.session.get(PatientProfile, patient_id) or abort(404, description="Patient not found")
    if not can_access_patient(user, patient_id):
        abort(403, description="You cannot access this patient")
    return success(patient.to_dict())


@bp.patch("/<int:patient_id>")
@jwt_required()
def update_patient(patient_id):
    user = current_user()
    patient = db.session.get(PatientProfile, patient_id) or abort(404, description="Patient not found")
    if user.role != "admin" and not (user.role == "patient" and patient.user_id == user.id):
        abort(403, description="You cannot update this patient")
    data = json_payload()
    if "date_of_birth" in data:
        patient.date_of_birth = parse_date(data["date_of_birth"])
    for field in (
        "gender",
        "blood_group",
        "address",
        "district",
        "emergency_contact",
        "insurance_id",
        "government_id",
    ):
        if field in data:
            setattr(patient, field, data[field])
    for field in ("full_name", "phone"):
        if field in data:
            setattr(patient.user, field, data[field])
    db.session.commit()
    return success(patient.to_dict(), "Patient updated")


@bp.delete("/<int:patient_id>")
@role_required("admin")
def delete_patient(patient_id):
    patient = db.session.get(PatientProfile, patient_id) or abort(404, description="Patient not found")
    patient.user.is_active = False
    db.session.commit()
    return success(patient.to_dict(), "Patient deactivated")
