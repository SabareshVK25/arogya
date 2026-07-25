from flask import Blueprint, abort, request
from flask_jwt_extended import jwt_required

from ..extensions import db
from ..models import DoctorProfile, User
from ..services.permissions import current_user, owns_doctor, role_required
from ..services.users import create_user_with_profile
from ..utils.responses import json_payload, success

bp = Blueprint("doctors", __name__)


@bp.get("")
@jwt_required(optional=True)
def list_doctors():
    query = DoctorProfile.query.join(User).filter(User.is_active.is_(True))
    specialty = request.args.get("specialty")
    hospital_id = request.args.get("hospital_id")
    search = request.args.get("search")
    if specialty:
        query = query.filter(DoctorProfile.specialty.ilike(f"%{specialty}%"))
    if hospital_id:
        query = query.filter(DoctorProfile.hospital_id == int(hospital_id))
    if search:
        query = query.filter(User.full_name.ilike(f"%{search}%"))
    doctors = query.order_by(DoctorProfile.specialty.asc(), User.full_name.asc()).all()
    return success([doctor.to_dict() for doctor in doctors])


@bp.post("")
@role_required("admin", "hospital")
def create_doctor():
    user = current_user()
    data = json_payload()
    data["role"] = "doctor"
    if user.role == "hospital" and user.owned_hospitals and not data.get("hospital_id"):
        data["hospital_id"] = user.owned_hospitals[0].id
    doctor_user = create_user_with_profile(data)
    db.session.commit()
    return success(doctor_user.doctor_profile.to_dict(), "Doctor created", 201)


@bp.get("/<int:doctor_id>")
@jwt_required(optional=True)
def get_doctor(doctor_id):
    doctor = db.session.get(DoctorProfile, doctor_id) or abort(404, description="Doctor not found")
    return success(doctor.to_dict())


@bp.patch("/<int:doctor_id>")
@jwt_required()
def update_doctor(doctor_id):
    user = current_user()
    doctor = db.session.get(DoctorProfile, doctor_id) or abort(404, description="Doctor not found")
    if user.role != "admin" and not owns_doctor(user, doctor_id):
        abort(403, description="You cannot update this doctor")
    data = json_payload()
    for field in (
        "hospital_id",
        "specialty",
        "qualification",
        "experience_years",
        "consultation_fee",
        "available_for_telemedicine",
        "bio",
    ):
        if field in data:
            setattr(doctor, field, data[field])
    for field in ("full_name", "phone"):
        if field in data:
            setattr(doctor.user, field, data[field])
    db.session.commit()
    return success(doctor.to_dict(), "Doctor updated")


@bp.delete("/<int:doctor_id>")
@role_required("admin")
def delete_doctor(doctor_id):
    doctor = db.session.get(DoctorProfile, doctor_id) or abort(404, description="Doctor not found")
    doctor.user.is_active = False
    db.session.commit()
    return success(doctor.to_dict(), "Doctor deactivated")
