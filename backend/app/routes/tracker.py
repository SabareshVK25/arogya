from datetime import datetime

from flask import Blueprint, abort, request
from flask_jwt_extended import jwt_required

from ..extensions import db
from ..models import HealthMetric
from ..services.permissions import can_access_patient, current_user
from ..utils.responses import json_payload, require_fields, success

bp = Blueprint("tracker", __name__)


def parse_datetime(value):
    return datetime.fromisoformat(value) if value else datetime.utcnow()


@bp.get("/metrics")
@jwt_required()
def list_metrics():
    user = current_user()
    patient_id = request.args.get("patient_id", type=int)
    metric_type = request.args.get("metric_type")
    if user.role == "patient":
        patient_id = user.patient_profile.id
    if not patient_id:
        abort(400, description="patient_id is required")
    if not can_access_patient(user, patient_id):
        abort(403, description="You cannot access these metrics")
    query = HealthMetric.query.filter(HealthMetric.patient_id == patient_id)
    if metric_type:
        query = query.filter(HealthMetric.metric_type == metric_type)
    metrics = query.order_by(HealthMetric.measured_at.desc()).all()
    return success([metric.to_dict() for metric in metrics])


@bp.post("/metrics")
@jwt_required()
def create_metric():
    user = current_user()
    data = json_payload()
    require_fields(data, ["metric_type", "value", "unit"])
    patient_id = data.get("patient_id")
    if user.role == "patient":
        patient_id = user.patient_profile.id
    if not patient_id or not can_access_patient(user, int(patient_id)):
        abort(403, description="You cannot create metrics for this patient")
    metric = HealthMetric(
        patient_id=patient_id,
        metric_type=data["metric_type"],
        value=float(data["value"]),
        unit=data["unit"],
        measured_at=parse_datetime(data.get("measured_at")),
        notes=data.get("notes"),
    )
    db.session.add(metric)
    db.session.commit()
    return success(metric.to_dict(), "Health metric recorded", 201)


@bp.patch("/metrics/<int:metric_id>")
@jwt_required()
def update_metric(metric_id):
    user = current_user()
    metric = db.session.get(HealthMetric, metric_id) or abort(404, description="Metric not found")
    if user.role != "admin" and not (user.role == "patient" and metric.patient_id == user.patient_profile.id):
        abort(403, description="You cannot update this metric")
    data = json_payload()
    for field in ("metric_type", "value", "unit", "notes"):
        if field in data:
            setattr(metric, field, data[field])
    if "measured_at" in data:
        metric.measured_at = parse_datetime(data["measured_at"])
    db.session.commit()
    return success(metric.to_dict(), "Health metric updated")


@bp.delete("/metrics/<int:metric_id>")
@jwt_required()
def delete_metric(metric_id):
    user = current_user()
    metric = db.session.get(HealthMetric, metric_id) or abort(404, description="Metric not found")
    if user.role != "admin" and not (user.role == "patient" and metric.patient_id == user.patient_profile.id):
        abort(403, description="You cannot delete this metric")
    db.session.delete(metric)
    db.session.commit()
    return success({"id": metric_id}, "Health metric deleted")


@bp.get("/summary")
@jwt_required()
def metric_summary():
    user = current_user()
    patient_id = request.args.get("patient_id", type=int)
    if user.role == "patient":
        patient_id = user.patient_profile.id
    if not patient_id or not can_access_patient(user, patient_id):
        abort(403, description="You cannot access this tracker summary")
    metrics = (
        HealthMetric.query.filter_by(patient_id=patient_id)
        .order_by(HealthMetric.metric_type.asc(), HealthMetric.measured_at.desc())
        .all()
    )
    latest = {}
    for metric in metrics:
        latest.setdefault(metric.metric_type, metric.to_dict())
    return success({"latest": latest, "total_entries": len(metrics)})
