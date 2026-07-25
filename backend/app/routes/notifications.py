from flask import Blueprint, abort
from flask_jwt_extended import jwt_required

from ..extensions import db
from ..models import Notification, User
from ..services.permissions import current_user, role_required
from ..utils.responses import json_payload, require_fields, success

bp = Blueprint("notifications", __name__)


@bp.get("")
@jwt_required()
def list_notifications():
    user = current_user()
    notifications = (
        Notification.query.filter_by(user_id=user.id)
        .order_by(Notification.created_at.desc())
        .limit(100)
        .all()
    )
    return success([notification.to_dict() for notification in notifications])


@bp.post("")
@role_required("admin")
def create_notification():
    data = json_payload()
    require_fields(data, ["title", "message"])
    users = []
    if data.get("user_id"):
        users = [db.session.get(User, int(data["user_id"])) or abort(404, description="User not found")]
    elif data.get("role"):
        users = User.query.filter_by(role=data["role"], is_active=True).all()
    else:
        users = User.query.filter_by(is_active=True).all()
    notifications = [
        Notification(
            user_id=user.id,
            title=data["title"],
            message=data["message"],
            category=data.get("category", "general"),
        )
        for user in users
    ]
    db.session.add_all(notifications)
    db.session.commit()
    return success([notification.to_dict() for notification in notifications], "Notification sent", 201)


@bp.patch("/<int:notification_id>")
@jwt_required()
def update_notification(notification_id):
    user = current_user()
    notification = db.session.get(Notification, notification_id) or abort(
        404, description="Notification not found"
    )
    if notification.user_id != user.id and user.role != "admin":
        abort(403, description="You cannot update this notification")
    data = json_payload()
    if "is_read" in data:
        notification.is_read = bool(data["is_read"])
    db.session.commit()
    return success(notification.to_dict(), "Notification updated")


@bp.post("/mark-all-read")
@jwt_required()
def mark_all_read():
    user = current_user()
    Notification.query.filter_by(user_id=user.id, is_read=False).update({"is_read": True})
    db.session.commit()
    return success({"updated": True}, "Notifications marked read")


@bp.delete("/<int:notification_id>")
@jwt_required()
def delete_notification(notification_id):
    user = current_user()
    notification = db.session.get(Notification, notification_id) or abort(
        404, description="Notification not found"
    )
    if notification.user_id != user.id and user.role != "admin":
        abort(403, description="You cannot delete this notification")
    db.session.delete(notification)
    db.session.commit()
    return success({"id": notification_id}, "Notification deleted")
