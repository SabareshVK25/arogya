from datetime import datetime

from flask import jsonify, request


def success(data=None, message=None, status=200, **meta):
    payload = {"data": data, "timestamp": datetime.utcnow().isoformat()}
    if message:
        payload["message"] = message
    if meta:
        payload["meta"] = meta
    return jsonify(payload), status


def error(message, status=400, code="Bad request"):
    return jsonify({"error": code, "message": message}), status


def json_payload():
    data = request.get_json(silent=True)
    if data is None:
        raise ValueError("Request body must be valid JSON")
    return data


def require_fields(data, fields):
    missing = [field for field in fields if data.get(field) in (None, "")]
    if missing:
        raise ValueError(f"Missing required field(s): {', '.join(missing)}")
