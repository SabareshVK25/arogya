from uuid import uuid4

from flask import Blueprint, abort, request
from flask_jwt_extended import jwt_required

from ..extensions import db
from ..models import HealthScheme, SchemeEnrollment
from ..services.permissions import current_user, role_required
from ..utils.responses import json_payload, require_fields, success

bp = Blueprint("schemes", __name__)


@bp.get("")
def list_schemes():
    query = HealthScheme.query.filter(HealthScheme.is_active.is_(True))
    district = request.args.get("district")
    if district:
        query = query.filter((HealthScheme.district == district) | (HealthScheme.district.is_(None)))
    schemes = query.order_by(HealthScheme.name.asc()).all()
    return success([scheme.to_dict() for scheme in schemes])


@bp.post("")
@role_required("admin")
def create_scheme():
    data = json_payload()
    require_fields(data, ["name", "description", "eligibility", "benefits"])
    scheme = HealthScheme(
        name=data["name"],
        description=data["description"],
        eligibility=data["eligibility"],
        benefits=data["benefits"],
        application_url=data.get("application_url"),
        district=data.get("district"),
        state_sponsored=bool(data.get("state_sponsored", True)),
        is_active=bool(data.get("is_active", True)),
    )
    db.session.add(scheme)
    db.session.commit()
    return success(scheme.to_dict(), "Health scheme created", 201)


@bp.patch("/<int:scheme_id>")
@role_required("admin")
def update_scheme(scheme_id):
    scheme = db.session.get(HealthScheme, scheme_id) or abort(404, description="Scheme not found")
    data = json_payload()
    for field in (
        "name",
        "description",
        "eligibility",
        "benefits",
        "application_url",
        "district",
        "state_sponsored",
        "is_active",
    ):
        if field in data:
            setattr(scheme, field, data[field])
    db.session.commit()
    return success(scheme.to_dict(), "Health scheme updated")


@bp.delete("/<int:scheme_id>")
@role_required("admin")
def delete_scheme(scheme_id):
    scheme = db.session.get(HealthScheme, scheme_id) or abort(404, description="Scheme not found")
    scheme.is_active = False
    db.session.commit()
    return success(scheme.to_dict(), "Health scheme archived")


@bp.get("/enrollments")
@jwt_required()
def list_enrollments():
    user = current_user()
    query = SchemeEnrollment.query
    if user.role == "patient" and user.patient_profile:
        query = query.filter(SchemeEnrollment.patient_id == user.patient_profile.id)
    elif user.role != "admin":
        abort(403, description="You cannot access scheme enrollments")
    enrollments = query.order_by(SchemeEnrollment.created_at.desc()).all()
    return success([enrollment.to_dict() for enrollment in enrollments])


@bp.post("/enrollments")
@jwt_required()
def enroll_scheme():
    user = current_user()
    data = json_payload()
    require_fields(data, ["scheme_id"])
    patient_id = data.get("patient_id")
    if user.role == "patient":
        patient_id = user.patient_profile.id
    elif user.role != "admin":
        abort(403, description="You cannot enroll patients in schemes")
    scheme = db.session.get(HealthScheme, int(data["scheme_id"])) or abort(
        404, description="Scheme not found"
    )
    enrollment = SchemeEnrollment(
        patient_id=patient_id,
        scheme_id=scheme.id,
        status=data.get("status", "submitted"),
        application_number=f"TNH-{scheme.id}-{patient_id}-{uuid4().hex[:8].upper()}",
        notes=data.get("notes"),
    )
    db.session.add(enrollment)
    db.session.commit()
    return success(enrollment.to_dict(), "Scheme enrollment submitted", 201)


@bp.patch("/enrollments/<int:enrollment_id>")
@role_required("admin")
def update_enrollment(enrollment_id):
    enrollment = db.session.get(SchemeEnrollment, enrollment_id) or abort(
        404, description="Enrollment not found"
    )
    data = json_payload()
    for field in ("status", "notes"):
        if field in data:
            setattr(enrollment, field, data[field])
    db.session.commit()
    return success(enrollment.to_dict(), "Scheme enrollment updated")
