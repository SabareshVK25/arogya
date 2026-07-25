from flask import Blueprint, abort, request
from flask_jwt_extended import jwt_required

from ..extensions import db
from ..models import Hospital
from ..services.permissions import current_user, hospital_ids_for_user, role_required
from ..utils.responses import json_payload, require_fields, success

bp = Blueprint("hospitals", __name__)


@bp.get("")
@jwt_required(optional=True)
def list_hospitals():
    query = Hospital.query
    district = request.args.get("district")
    emergency = request.args.get("emergency")
    search = request.args.get("search")
    if district:
        query = query.filter(Hospital.district == district)
    if emergency is not None:
        query = query.filter(Hospital.emergency_available.is_(emergency.lower() == "true"))
    if search:
        query = query.filter(Hospital.name.ilike(f"%{search}%"))
    return success([hospital.to_dict() for hospital in query.order_by(Hospital.name.asc()).all()])


@bp.post("")
@role_required("admin", "hospital")
def create_hospital():
    user = current_user()
    data = json_payload()
    require_fields(data, ["name", "registration_number", "district", "address"])
    hospital = Hospital(
        owner_id=user.id if user.role == "hospital" else data.get("owner_id"),
        name=data["name"],
        hospital_type=data.get("hospital_type", "General"),
        registration_number=data["registration_number"],
        district=data["district"],
        address=data["address"],
        phone=data.get("phone"),
        email=data.get("email"),
        bed_capacity=int(data.get("bed_capacity") or 0),
        icu_beds=int(data.get("icu_beds") or 0),
        ambulance_count=int(data.get("ambulance_count") or 0),
        emergency_available=bool(data.get("emergency_available", True)),
        services=data.get("services") or [],
    )
    db.session.add(hospital)
    db.session.commit()
    return success(hospital.to_dict(), "Hospital created", 201)


@bp.get("/<int:hospital_id>")
@jwt_required(optional=True)
def get_hospital(hospital_id):
    hospital = db.session.get(Hospital, hospital_id) or abort(404, description="Hospital not found")
    return success(hospital.to_dict())


@bp.patch("/<int:hospital_id>")
@jwt_required()
def update_hospital(hospital_id):
    user = current_user()
    hospital = db.session.get(Hospital, hospital_id) or abort(404, description="Hospital not found")
    if user.role != "admin" and hospital_id not in hospital_ids_for_user(user):
        abort(403, description="You cannot update this hospital")
    data = json_payload()
    for field in (
        "name",
        "hospital_type",
        "district",
        "address",
        "phone",
        "email",
        "bed_capacity",
        "icu_beds",
        "ambulance_count",
        "emergency_available",
        "services",
    ):
        if field in data:
            setattr(hospital, field, data[field])
    db.session.commit()
    return success(hospital.to_dict(), "Hospital updated")


@bp.delete("/<int:hospital_id>")
@role_required("admin")
def delete_hospital(hospital_id):
    hospital = db.session.get(Hospital, hospital_id) or abort(404, description="Hospital not found")
    db.session.delete(hospital)
    db.session.commit()
    return success({"id": hospital_id}, "Hospital deleted")
