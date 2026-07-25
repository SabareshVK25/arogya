from flask import Blueprint, abort
from flask_jwt_extended import jwt_required

from ..extensions import db
from ..models import PatientProfile, Prescription
from ..services.permissions import can_access_patient, current_user
from ..services.users import parse_date
from ..utils.responses import json_payload, require_fields, success

bp = Blueprint("prescriptions", __name__)


def scoped_prescriptions(user):
    query = Prescription.query
    if user.role == "admin":
        return query
    if user.role == "patient" and user.patient_profile:
        return query.filter(Prescription.patient_id == user.patient_profile.id)
    if user.role == "doctor" and user.doctor_profile:
        return query.filter(Prescription.doctor_id == user.doctor_profile.id)
    return query.filter(False)


@bp.get("")
@jwt_required()
def list_prescriptions():
    user = current_user()
    prescriptions = scoped_prescriptions(user).order_by(Prescription.created_at.desc()).all()
    return success([prescription.to_dict() for prescription in prescriptions])


@bp.post("")
@jwt_required()
def create_prescription():
    user = current_user()
    if user.role not in {"admin", "doctor"}:
        abort(403, description="Only doctors and admins can create prescriptions")
    data = json_payload()
    require_fields(data, ["patient_id", "medications"])
    if not isinstance(data["medications"], list) or not data["medications"]:
        raise ValueError("medications must be a non-empty list")
    patient = db.session.get(PatientProfile, int(data["patient_id"])) or abort(
        404, description="Patient not found"
    )
    doctor_id = data.get("doctor_id")
    if user.role == "doctor":
        doctor_id = user.doctor_profile.id
    require_fields({"doctor_id": doctor_id}, ["doctor_id"])
    prescription = Prescription(
        patient_id=patient.id,
        doctor_id=doctor_id,
        appointment_id=data.get("appointment_id"),
        medical_record_id=data.get("medical_record_id"),
        medications=data["medications"],
        instructions=data.get("instructions"),
        valid_until=parse_date(data.get("valid_until")),
        status=data.get("status", "active"),
    )
    db.session.add(prescription)
    db.session.commit()
    return success(prescription.to_dict(), "Prescription created", 201)


@bp.get("/<int:prescription_id>")
@jwt_required()
def get_prescription(prescription_id):
    user = current_user()
    prescription = db.session.get(Prescription, prescription_id) or abort(
        404, description="Prescription not found"
    )
    if not can_access_patient(user, prescription.patient_id) and not scoped_prescriptions(user).filter(
        Prescription.id == prescription.id
    ).first():
        abort(403, description="You cannot access this prescription")
    return success(prescription.to_dict())


@bp.patch("/<int:prescription_id>")
@jwt_required()
def update_prescription(prescription_id):
    user = current_user()
    prescription = db.session.get(Prescription, prescription_id) or abort(
        404, description="Prescription not found"
    )
    if user.role == "doctor" and prescription.doctor_id != user.doctor_profile.id:
        abort(403, description="You cannot update this prescription")
    if user.role not in {"admin", "doctor"}:
        abort(403, description="You cannot update this prescription")
    data = json_payload()
    if "valid_until" in data:
        prescription.valid_until = parse_date(data["valid_until"])
    for field in ("medications", "instructions", "status", "appointment_id", "medical_record_id"):
        if field in data:
            setattr(prescription, field, data[field])
    db.session.commit()
    return success(prescription.to_dict(), "Prescription updated")


@bp.delete("/<int:prescription_id>")
@jwt_required()
def delete_prescription(prescription_id):
    user = current_user()
    prescription = db.session.get(Prescription, prescription_id) or abort(
        404, description="Prescription not found"
    )
    if user.role == "doctor" and prescription.doctor_id != user.doctor_profile.id:
        abort(403, description="You cannot revoke this prescription")
    if user.role not in {"admin", "doctor"}:
        abort(403, description="You cannot revoke this prescription")
    prescription.status = "revoked"
    db.session.commit()
    return success(prescription.to_dict(), "Prescription revoked")
