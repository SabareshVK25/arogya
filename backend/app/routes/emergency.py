from flask import Blueprint, abort
from flask_jwt_extended import get_jwt_identity, jwt_required

from ..extensions import db
from ..models import EmergencyRequest
from ..services.permissions import current_user, hospital_ids_for_user
from ..utils.responses import json_payload, require_fields, success

bp = Blueprint("emergency", __name__)


@bp.post("")
@jwt_required(optional=True)
def create_emergency_request():
    data = json_payload()
    user = current_user() if get_jwt_identity() else None
    payload = {
        **data,
        "name": data.get("name") or (user.full_name if user else None),
        "phone": data.get("phone") or (user.phone if user else None),
    }
    require_fields(payload, ["name", "phone", "location", "emergency_type"])
    request_record = EmergencyRequest(
        patient_id=user.patient_profile.id if user and user.patient_profile else None,
        name=payload["name"],
        phone=payload["phone"],
        location=payload["location"],
        latitude=payload.get("latitude"),
        longitude=payload.get("longitude"),
        emergency_type=payload["emergency_type"],
        severity=payload.get("severity", "high"),
        status="open",
        assigned_hospital_id=payload.get("assigned_hospital_id"),
        ambulance_dispatched=bool(payload.get("ambulance_dispatched", False)),
        notes=payload.get("notes"),
    )
    db.session.add(request_record)
    db.session.commit()
    return success(request_record.to_dict(), "Emergency request created", 201)


@bp.get("")
@jwt_required()
def list_emergency_requests():
    user = current_user()
    query = EmergencyRequest.query
    if user.role == "patient" and user.patient_profile:
        query = query.filter(EmergencyRequest.patient_id == user.patient_profile.id)
    elif user.role == "hospital":
        owned = hospital_ids_for_user(user)
        query = query.filter(
            (EmergencyRequest.assigned_hospital_id.in_(owned or [0]))
            | (EmergencyRequest.assigned_hospital_id.is_(None))
        )
    elif user.role != "admin":
        abort(403, description="You cannot access emergency requests")
    requests = query.order_by(EmergencyRequest.created_at.desc()).all()
    return success([request_record.to_dict() for request_record in requests])


@bp.patch("/<int:request_id>")
@jwt_required()
def update_emergency_request(request_id):
    user = current_user()
    request_record = db.session.get(EmergencyRequest, request_id) or abort(
        404, description="Emergency request not found"
    )
    if user.role == "hospital" and request_record.assigned_hospital_id not in (
        hospital_ids_for_user(user) + [None]
    ):
        abort(403, description="You cannot update this emergency request")
    if user.role not in {"admin", "hospital"}:
        abort(403, description="You cannot update this emergency request")
    data = json_payload()
    for field in (
        "status",
        "assigned_hospital_id",
        "ambulance_dispatched",
        "severity",
        "notes",
    ):
        if field in data:
            setattr(request_record, field, data[field])
    db.session.commit()
    return success(request_record.to_dict(), "Emergency request updated")
