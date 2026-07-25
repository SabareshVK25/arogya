from datetime import datetime

from flask import Blueprint, abort
from flask_jwt_extended import jwt_required

from ..extensions import db
from ..models import LabReport, PatientProfile
from ..services.permissions import can_access_patient, current_user, hospital_ids_for_user
from ..utils.responses import json_payload, require_fields, success

bp = Blueprint("lab_reports", __name__)


def parse_datetime(value):
    return datetime.fromisoformat(value) if value else None


def scoped_reports(user):
    query = LabReport.query
    if user.role == "admin":
        return query
    if user.role == "patient" and user.patient_profile:
        return query.filter(LabReport.patient_id == user.patient_profile.id)
    if user.role == "doctor" and user.doctor_profile:
        return query.filter(LabReport.doctor_id == user.doctor_profile.id)
    if user.role == "hospital":
        return query.filter(LabReport.hospital_id.in_(hospital_ids_for_user(user) or [0]))
    return query.filter(False)


@bp.get("")
@jwt_required()
def list_reports():
    user = current_user()
    reports = scoped_reports(user).order_by(LabReport.created_at.desc()).all()
    return success([report.to_dict() for report in reports])


@bp.post("")
@jwt_required()
def create_report():
    user = current_user()
    if user.role not in {"admin", "doctor", "hospital"}:
        abort(403, description="Only care providers can create lab reports")
    data = json_payload()
    require_fields(data, ["patient_id", "test_name"])
    patient = db.session.get(PatientProfile, int(data["patient_id"])) or abort(
        404, description="Patient not found"
    )
    doctor_id = data.get("doctor_id")
    if user.role == "doctor":
        doctor_id = user.doctor_profile.id
    report = LabReport(
        patient_id=patient.id,
        doctor_id=doctor_id,
        hospital_id=data.get("hospital_id"),
        appointment_id=data.get("appointment_id"),
        test_name=data["test_name"],
        result_summary=data.get("result_summary"),
        result_values=data.get("result_values") or {},
        report_url=data.get("report_url"),
        status=data.get("status", "ordered"),
        collected_at=parse_datetime(data.get("collected_at")),
        reported_at=parse_datetime(data.get("reported_at")),
    )
    db.session.add(report)
    db.session.commit()
    return success(report.to_dict(), "Lab report created", 201)


@bp.get("/<int:report_id>")
@jwt_required()
def get_report(report_id):
    user = current_user()
    report = db.session.get(LabReport, report_id) or abort(404, description="Lab report not found")
    if not can_access_patient(user, report.patient_id) and not scoped_reports(user).filter(
        LabReport.id == report.id
    ).first():
        abort(403, description="You cannot access this report")
    return success(report.to_dict())


@bp.patch("/<int:report_id>")
@jwt_required()
def update_report(report_id):
    user = current_user()
    report = db.session.get(LabReport, report_id) or abort(404, description="Lab report not found")
    if user.role == "doctor" and report.doctor_id != user.doctor_profile.id:
        abort(403, description="You cannot update this report")
    if user.role == "hospital" and report.hospital_id not in hospital_ids_for_user(user):
        abort(403, description="You cannot update this report")
    if user.role not in {"admin", "doctor", "hospital"}:
        abort(403, description="You cannot update this report")
    data = json_payload()
    for field in (
        "test_name",
        "result_summary",
        "result_values",
        "report_url",
        "status",
        "appointment_id",
        "hospital_id",
    ):
        if field in data:
            setattr(report, field, data[field])
    if "collected_at" in data:
        report.collected_at = parse_datetime(data["collected_at"])
    if "reported_at" in data:
        report.reported_at = parse_datetime(data["reported_at"])
    db.session.commit()
    return success(report.to_dict(), "Lab report updated")


@bp.delete("/<int:report_id>")
@jwt_required()
def delete_report(report_id):
    user = current_user()
    report = db.session.get(LabReport, report_id) or abort(404, description="Lab report not found")
    if user.role not in {"admin", "doctor", "hospital"}:
        abort(403, description="You cannot delete this report")
    db.session.delete(report)
    db.session.commit()
    return success({"id": report_id}, "Lab report deleted")
