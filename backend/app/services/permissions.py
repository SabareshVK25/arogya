from functools import wraps

from flask import abort
from flask_jwt_extended import get_jwt_identity, verify_jwt_in_request

from ..extensions import db
from ..models import Hospital, User


def current_user():
    identity = get_jwt_identity()
    if identity is None:
        return None
    user = db.session.get(User, int(identity))
    if not user or not user.is_active:
        abort(401, description="User is inactive or no longer exists")
    return user


def role_required(*roles):
    def decorator(fn):
        @wraps(fn)
        def wrapper(*args, **kwargs):
            verify_jwt_in_request()
            user = current_user()
            if user.role not in roles:
                abort(403, description="You do not have permission to perform this action")
            return fn(*args, **kwargs)

        return wrapper

    return decorator


def hospital_ids_for_user(user):
    if user.role == "admin":
        return [hospital.id for hospital in Hospital.query.all()]
    if user.role == "hospital":
        return [hospital.id for hospital in user.owned_hospitals]
    if user.role == "doctor" and user.doctor_profile and user.doctor_profile.hospital_id:
        return [user.doctor_profile.hospital_id]
    return []


def owns_patient(user, patient_id):
    return user.role == "patient" and user.patient_profile and user.patient_profile.id == patient_id


def owns_doctor(user, doctor_id):
    return user.role == "doctor" and user.doctor_profile and user.doctor_profile.id == doctor_id


def can_access_patient(user, patient_id):
    if user.role == "admin" or owns_patient(user, patient_id):
        return True
    if user.role == "doctor" and user.doctor_profile:
        return any(appt.patient_id == patient_id for appt in user.doctor_profile.appointments)
    return False
