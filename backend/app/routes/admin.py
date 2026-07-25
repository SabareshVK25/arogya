from datetime import datetime

from flask import Blueprint, abort, request

from ..extensions import db
from ..models import User
from ..services.permissions import current_user, role_required
from ..services.users import create_user_with_profile
from ..utils.responses import json_payload, success

bp = Blueprint("admin", __name__)


@bp.get("/users")
@role_required("admin")
def list_users():
    query = User.query
    role = request.args.get("role")
    search = request.args.get("search")
    if role:
        query = query.filter(User.role == role)
    if search:
        query = query.filter(User.full_name.ilike(f"%{search}%"))
    users = query.order_by(User.created_at.desc()).all()
    return success([user.public_dict() for user in users])


@bp.post("/users")
@role_required("admin")
def create_user():
    data = json_payload()
    if data.get("role") == "doctor":
        data["approval_status"] = data.get("approval_status", "approved")
        data["is_active"] = data.get("is_active", True)
    user = create_user_with_profile(data)
    db.session.commit()
    return success(user.public_dict(), "User created", 201)


@bp.get("/users/<int:user_id>")
@role_required("admin")
def get_user(user_id):
    user = db.session.get(User, user_id) or abort(404, description="User not found")
    return success(user.public_dict())


@bp.patch("/users/<int:user_id>")
@role_required("admin")
def update_user(user_id):
    admin = current_user()
    user = db.session.get(User, user_id) or abort(404, description="User not found")
    data = json_payload()
    for field in ("full_name", "phone", "is_active", "approval_status", "approval_notes", "license_document_url"):
        if field in data:
            setattr(user, field, data[field])
    if user.role == "doctor" and "approval_status" in data:
        user.is_active = data["approval_status"] == "approved"
        user.reviewed_by_id = admin.id
        user.reviewed_at = datetime.utcnow()
    if "password" in data:
        if len(data["password"]) < 8:
            raise ValueError("Password must contain at least 8 characters")
        user.set_password(data["password"])
    db.session.commit()
    return success(user.public_dict(), "User updated")


@bp.delete("/users/<int:user_id>")
@role_required("admin")
def deactivate_user(user_id):
    user = db.session.get(User, user_id) or abort(404, description="User not found")
    user.is_active = False
    db.session.commit()
    return success(user.public_dict(), "User deactivated")
