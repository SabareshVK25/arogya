from datetime import datetime

from flask import Blueprint, abort, request
from flask_jwt_extended import jwt_required

from ..extensions import db
from ..models import Appointment, DoctorProfile, PatientProfile
from ..services.permissions import current_user, hospital_ids_for_user
from ..utils.responses import json_payload, require_fields, success

bp = Blueprint("appointments", __name__)


def parse_datetime(value):
    if not value:
        raise ValueError("scheduled_at is required")
    return datetime.fromisoformat(value.replace("Z", "+00:00")).replace(tzinfo=None)


def scoped_appointments(user):
    query = Appointment.query
    if user.role == "admin":
        return query
    if user.role == "patient" and user.patient_profile:
        return query.filter(Appointment.patient_id == user.patient_profile.id)
    if user.role == "doctor" and user.doctor_profile:
        return query.filter(Appointment.doctor_id == user.doctor_profile.id)
    if user.role == "hospital":
        return query.filter(Appointment.hospital_id.in_(hospital_ids_for_user(user) or [0]))
    return query.filter(False)


def can_access_appointment(user, appointment):
    return scoped_appointments(user).filter(Appointment.id == appointment.id).first() is not None


@bp.get("")
@jwt_required()
def list_appointments():
    user = current_user()
    query = scoped_appointments(user)
    status = request.args.get("status")
    if status:
        query = query.filter(Appointment.status == status)
    return success(
        [appointment.to_dict() for appointment in query.order_by(Appointment.scheduled_at.desc()).all()]
    )


@bp.post("")
@jwt_required()
def create_appointment():
    user = current_user()
    data = json_payload()
    require_fields(data, ["doctor_id", "scheduled_at", "reason"])

    doctor = db.session.get(DoctorProfile, int(data["doctor_id"])) or abort(
        404, description="Doctor not found"
    )
    if not doctor.user.is_active or doctor.user.approval_status != "approved":
        abort(400, description="Selected doctor is not approved for appointments")
    if user.role == "patient":
        if not user.patient_profile:
            abort(400, description="Patient profile is required")
        patient_id = user.patient_profile.id
    else:
        require_fields(data, ["patient_id"])
        patient = db.session.get(PatientProfile, int(data["patient_id"])) or abort(
            404, description="Patient not found"
        )
        patient_id = patient.id

    hospital_id = data.get("hospital_id") or doctor.hospital_id
    appointment = Appointment(
        patient_id=patient_id,
        doctor_id=doctor.id,
        hospital_id=hospital_id,
        scheduled_at=parse_datetime(data["scheduled_at"]),
        reason=data["reason"],
        symptoms=data.get("symptoms"),
        status=data.get("status", "requested"),
        mode=data.get("mode", "in_person"),
        notes=data.get("notes"),
        fee=data.get("fee", doctor.consultation_fee or 0),
        payment_status=data.get("payment_status", "unpaid"),
        payment_reference=data.get("payment_reference"),
    )
    db.session.add(appointment)
    db.session.commit()
    return success(appointment.to_dict(), "Appointment booked", 201)


@bp.get("/<int:appointment_id>")
@jwt_required()
def get_appointment(appointment_id):
    user = current_user()
    appointment = db.session.get(Appointment, appointment_id) or abort(
        404, description="Appointment not found"
    )
    if not can_access_appointment(user, appointment):
        abort(403, description="You cannot access this appointment")
    return success(appointment.to_dict())


@bp.patch("/<int:appointment_id>")
@jwt_required()
def update_appointment(appointment_id):
    user = current_user()
    appointment = db.session.get(Appointment, appointment_id) or abort(
        404, description="Appointment not found"
    )
    if not can_access_appointment(user, appointment):
        abort(403, description="You cannot update this appointment")
    data = json_payload()
    if "scheduled_at" in data:
        appointment.scheduled_at = parse_datetime(data["scheduled_at"])
        appointment.reschedule_reason = data.get("reschedule_reason", appointment.reschedule_reason)
        appointment.status = "rescheduled" if appointment.status not in {"cancelled", "completed"} else appointment.status
    if data.get("status") == "checked_in":
        appointment.checked_in_at = datetime.utcnow()
    if data.get("status") == "completed":
        appointment.completed_at = datetime.utcnow()
        if appointment.payment_status == "unpaid":
            appointment.payment_status = "paid"
    if data.get("status") == "cancelled":
        appointment.cancellation_reason = data.get("cancellation_reason", appointment.cancellation_reason)
    allowed = {
        "reason",
        "symptoms",
        "status",
        "mode",
        "notes",
        "fee",
        "payment_status",
        "payment_reference",
        "cancellation_reason",
        "reschedule_reason",
    }
    if user.role == "patient":
        allowed = {"scheduled_at", "reason", "symptoms", "mode", "reschedule_reason", "payment_status", "payment_reference"}
        if data.get("status") == "cancelled":
            allowed.update({"status", "cancellation_reason"})
    for field in allowed:
        if field in data and field != "scheduled_at":
            setattr(appointment, field, data[field])
    db.session.commit()
    return success(appointment.to_dict(), "Appointment updated")


@bp.delete("/<int:appointment_id>")
@jwt_required()
def delete_appointment(appointment_id):
    user = current_user()
    appointment = db.session.get(Appointment, appointment_id) or abort(
        404, description="Appointment not found"
    )
    if user.role not in {"admin", "doctor", "hospital"} and not can_access_appointment(user, appointment):
        abort(403, description="You cannot cancel this appointment")
    appointment.status = "cancelled"
    db.session.commit()
    return success(appointment.to_dict(), "Appointment cancelled")
