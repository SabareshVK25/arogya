from datetime import datetime

from flask import Blueprint, abort
from flask_jwt_extended import jwt_required

from ..extensions import db
from ..models import MedicalRecord, PatientProfile
from ..services.permissions import can_access_patient, current_user, hospital_ids_for_user
from ..utils.responses import json_payload, require_fields, success

bp = Blueprint("medical_records", __name__)


def scoped_records(user):
    query = MedicalRecord.query
    if user.role == "admin":
        return query
    if user.role == "patient" and user.patient_profile:
        return query.filter(MedicalRecord.patient_id == user.patient_profile.id)
    if user.role == "doctor" and user.doctor_profile:
        return query.filter(MedicalRecord.doctor_id == user.doctor_profile.id)
    if user.role == "hospital":
        return query.filter(MedicalRecord.hospital_id.in_(hospital_ids_for_user(user) or [0]))
    return query.filter(False)


@bp.get("")
@jwt_required()
def list_records():
    user = current_user()
    records = scoped_records(user).order_by(MedicalRecord.recorded_at.desc()).all()
    return success([record.to_dict() for record in records])


@bp.post("")
@jwt_required()
def create_record():
    user = current_user()
    if user.role not in {"admin", "doctor", "hospital"}:
        abort(403, description="Only clinical staff can create medical records")
    data = json_payload()
    require_fields(data, ["patient_id", "title", "diagnosis"])
    patient = db.session.get(PatientProfile, int(data["patient_id"])) or abort(
        404, description="Patient not found"
    )
    doctor_id = data.get("doctor_id")
    if user.role == "doctor":
        doctor_id = user.doctor_profile.id
    hospital_id = data.get("hospital_id")
    if user.role == "hospital" and hospital_id not in hospital_ids_for_user(user):
        abort(403, description="Hospital does not own this record")
    record = MedicalRecord(
        patient_id=patient.id,
        doctor_id=doctor_id,
        hospital_id=hospital_id,
        appointment_id=data.get("appointment_id"),
        title=data["title"],
        diagnosis=data["diagnosis"],
        treatment_plan=data.get("treatment_plan"),
        allergies=data.get("allergies"),
        vitals=data.get("vitals") or {},
        attachments=data.get("attachments") or [],
        recorded_at=datetime.fromisoformat(data["recorded_at"]) if data.get("recorded_at") else datetime.utcnow(),
    )
    db.session.add(record)
    db.session.commit()
    return success(record.to_dict(), "Medical record created", 201)


@bp.get("/<int:record_id>")
@jwt_required()
def get_record(record_id):
    user = current_user()
    record = db.session.get(MedicalRecord, record_id) or abort(404, description="Record not found")
    if not can_access_patient(user, record.patient_id) and not scoped_records(user).filter(
        MedicalRecord.id == record.id
    ).first():
        abort(403, description="You cannot access this record")
    return success(record.to_dict())


@bp.patch("/<int:record_id>")
@jwt_required()
def update_record(record_id):
    user = current_user()
    record = db.session.get(MedicalRecord, record_id) or abort(404, description="Record not found")
    if user.role == "doctor" and record.doctor_id != user.doctor_profile.id:
        abort(403, description="You cannot update this record")
    if user.role == "hospital" and record.hospital_id not in hospital_ids_for_user(user):
        abort(403, description="You cannot update this record")
    if user.role == "patient":
        abort(403, description="Patients cannot update clinical records")
    data = json_payload()
    for field in (
        "title",
        "diagnosis",
        "treatment_plan",
        "allergies",
        "vitals",
        "attachments",
        "appointment_id",
    ):
        if field in data:
            setattr(record, field, data[field])
    db.session.commit()
    return success(record.to_dict(), "Medical record updated")


@bp.delete("/<int:record_id>")
@jwt_required()
def delete_record(record_id):
    user = current_user()
    record = db.session.get(MedicalRecord, record_id) or abort(404, description="Record not found")
    if user.role == "doctor" and record.doctor_id != user.doctor_profile.id:
        abort(403, description="You cannot delete this record")
    if user.role == "hospital" and record.hospital_id not in hospital_ids_for_user(user):
        abort(403, description="You cannot delete this record")
    if user.role not in {"admin", "doctor", "hospital"}:
        abort(403, description="You cannot delete this record")
    db.session.delete(record)
    db.session.commit()
    return success({"id": record_id}, "Medical record deleted")
