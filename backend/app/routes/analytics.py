from datetime import datetime, timedelta

from flask import Blueprint, abort
from flask_jwt_extended import jwt_required
from sqlalchemy import func

from ..extensions import db
from ..models import (
    Appointment,
    EmergencyRequest,
    HealthMetric,
    Hospital,
    MedicalRecord,
    PharmacyOrder,
    Prescription,
    DoctorProfile,
    User,
)
from ..services.permissions import current_user, hospital_ids_for_user
from ..utils.responses import success

bp = Blueprint("analytics", __name__)


def counts_by_status(model, field):
    rows = db.session.query(field, func.count(model.id)).group_by(field).all()
    return {status: count for status, count in rows}


@bp.get("")
@jwt_required()
def analytics_overview():
    user = current_user()
    now = datetime.utcnow()
    if user.role == "admin":
        return success(
            {
                "users": counts_by_status(User, User.role),
                "appointments": counts_by_status(Appointment, Appointment.status),
                "emergencies": counts_by_status(EmergencyRequest, EmergencyRequest.status),
                "hospitals": Hospital.query.count(),
                "capacity": {
                    "beds": db.session.query(func.coalesce(func.sum(Hospital.bed_capacity), 0)).scalar(),
                    "icu_beds": db.session.query(func.coalesce(func.sum(Hospital.icu_beds), 0)).scalar(),
                    "ambulances": db.session.query(func.coalesce(func.sum(Hospital.ambulance_count), 0)).scalar(),
                },
            }
        )
    if user.role == "patient" and user.patient_profile:
        return success(
            {
                "upcoming_appointments": Appointment.query.filter(
                    Appointment.patient_id == user.patient_profile.id,
                    Appointment.scheduled_at >= now,
                    Appointment.status.in_(["requested", "confirmed"]),
                ).count(),
                "medical_records": MedicalRecord.query.filter_by(patient_id=user.patient_profile.id).count(),
                "active_prescriptions": Prescription.query.filter_by(
                    patient_id=user.patient_profile.id, status="active"
                ).count(),
                "pharmacy_orders": PharmacyOrder.query.filter_by(patient_id=user.patient_profile.id).count(),
                "tracker_entries": HealthMetric.query.filter_by(patient_id=user.patient_profile.id).count(),
            }
        )
    if user.role == "doctor" and user.doctor_profile:
        start = now.replace(hour=0, minute=0, second=0, microsecond=0)
        end = start + timedelta(days=1)
        patient_rows = (
            db.session.query(Appointment.patient_id)
            .filter(Appointment.doctor_id == user.doctor_profile.id)
            .distinct()
            .count()
        )
        return success(
            {
                "today_appointments": Appointment.query.filter(
                    Appointment.doctor_id == user.doctor_profile.id,
                    Appointment.scheduled_at >= start,
                    Appointment.scheduled_at < end,
                ).count(),
                "total_patients": patient_rows,
                "prescriptions": Prescription.query.filter_by(doctor_id=user.doctor_profile.id).count(),
                "records": MedicalRecord.query.filter_by(doctor_id=user.doctor_profile.id).count(),
            }
        )
    if user.role == "hospital":
        owned = hospital_ids_for_user(user)
        return success(
            {
                "hospitals": len(owned),
                "doctors": DoctorProfile.query.filter(DoctorProfile.hospital_id.in_(owned or [0])).count(),
                "appointments": Appointment.query.filter(Appointment.hospital_id.in_(owned or [0])).count(),
                "open_emergencies": EmergencyRequest.query.filter(
                    EmergencyRequest.assigned_hospital_id.in_(owned or [0]),
                    EmergencyRequest.status.in_(["open", "dispatched"]),
                ).count(),
            }
        )
    abort(403, description="Analytics are not available for this role")
