from datetime import datetime

from flask import Blueprint, current_app, request
from flask_jwt_extended import create_access_token, create_refresh_token, jwt_required

from ..extensions import db
from ..models import User
from ..services.permissions import current_user
from ..services.users import create_user_with_profile
from ..utils.responses import json_payload, require_fields, success

bp = Blueprint("auth", __name__)


def issue_tokens(user):
    claims = {"role": user.role, "name": user.full_name}
    return {
        "access_token": create_access_token(identity=str(user.id), additional_claims=claims),
        "refresh_token": create_refresh_token(identity=str(user.id), additional_claims=claims),
        "user": user.public_dict(),
    }


@bp.post("/register")
def register():
    data = json_payload()
    role = str(data.get("role", "")).lower()
    if role == "admin" and User.query.filter_by(role="admin").first():
        bootstrap_token = current_app.config.get("ADMIN_BOOTSTRAP_TOKEN")
        provided_token = request.headers.get("X-Admin-Bootstrap-Token")
        if not bootstrap_token or provided_token != bootstrap_token:
            raise ValueError("Admin registration is restricted after the first admin exists")
    if role == "doctor":
        data["approval_status"] = "pending"
        data["is_active"] = False

    user = create_user_with_profile(data)
    if role == "doctor":
        user.license_document_url = data.get("license_document_url")
    db.session.commit()
    if user.role == "doctor" and user.approval_status != "approved":
        return success(
            {"requires_approval": True, "user": user.public_dict()},
            "Doctor registration submitted for admin approval",
            201,
        )
    return success(issue_tokens(user), "Registration complete", 201)


@bp.post("/login")
def login():
    data = json_payload()
    require_fields(data, ["email", "password"])
    user = User.query.filter_by(email=data["email"].strip().lower()).first()
    if not user or not user.check_password(data["password"]):
        return {"error": "Unauthorized", "message": "Invalid email or password"}, 401
    if user.role == "doctor" and user.approval_status == "pending":
        return {"error": "Unauthorized", "message": "Doctor account is waiting for admin approval"}, 403
    if user.role == "doctor" and user.approval_status == "rejected":
        return {"error": "Unauthorized", "message": "Doctor account was rejected by admin"}, 403
    if not user.is_active:
        return {"error": "Unauthorized", "message": "Account is inactive"}, 401
    user.last_login_at = datetime.utcnow()
    db.session.commit()
    return success(issue_tokens(user), "Login successful")


@bp.get("/me")
@jwt_required()
def me():
    return success(current_user().public_dict())


@bp.post("/refresh")
@jwt_required(refresh=True)
def refresh():
    user = current_user()
    return success(
        {
            "access_token": create_access_token(
                identity=str(user.id),
                additional_claims={"role": user.role, "name": user.full_name},
            )
        }
    )


@bp.patch("/profile")
@jwt_required()
def update_profile():
    user = current_user()
    data = json_payload()
    for field in ("full_name", "phone"):
        if field in data:
            setattr(user, field, data[field])
    if user.patient_profile:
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
                setattr(user.patient_profile, field, data[field])
    if user.doctor_profile:
        for field in (
            "specialty",
            "qualification",
            "experience_years",
            "consultation_fee",
            "available_for_telemedicine",
            "bio",
            "hospital_id",
        ):
            if field in data:
                setattr(user.doctor_profile, field, data[field])
    db.session.commit()
    return success(user.public_dict(), "Profile updated")
