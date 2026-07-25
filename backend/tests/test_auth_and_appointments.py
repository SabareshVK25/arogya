import sys
from pathlib import Path

import pytest

sys.path.append(str(Path(__file__).resolve().parents[1]))

from app import create_app
from app.config import TestingConfig
from app.extensions import db


@pytest.fixture()
def client():
    app = create_app(TestingConfig)
    with app.app_context():
        db.create_all()
        yield app.test_client()
        db.session.remove()
        db.drop_all()


def register(client, payload):
    response = client.post("/api/v1/auth/register", json=payload)
    assert response.status_code == 201, response.get_json()
    return response.get_json()["data"]


def test_patient_can_register_login_and_book_appointment(client):
    admin = register(
        client,
        {
            "email": "admin@example.com",
            "password": "Admin@12345",
            "full_name": "Admin User",
            "role": "admin",
        },
    )
    patient = register(
        client,
        {
            "email": "kavin@example.com",
            "password": "Patient@12345",
            "full_name": "Kavin Raj",
            "role": "patient",
            "phone": "9000000001",
            "district": "Madurai",
        },
    )
    hospital_owner = register(
        client,
        {
            "email": "hospital@example.com",
            "password": "Hospital@12345",
            "full_name": "Hospital Operator",
            "role": "hospital",
            "phone": "0452000000",
            "name": "Madurai Care Hospital",
            "registration_number": "TN-HOSP-TEST",
            "district": "Madurai",
            "address": "Main Road, Madurai",
        },
    )
    hospital_id = hospital_owner["user"]["owned_hospitals"][0]["id"]
    doctor_response = client.post(
        "/api/v1/admin/users",
        json={
            "email": "doctor@example.com",
            "password": "Doctor@12345",
            "full_name": "Dr Meena Raman",
            "role": "doctor",
            "registration_number": "TNMC-TEST-1",
            "specialty": "General Medicine",
            "hospital_id": hospital_id,
            "license_document_url": "https://example.com/license.pdf",
        },
        headers={"Authorization": f"Bearer {admin['access_token']}"},
    )
    assert doctor_response.status_code == 201, doctor_response.get_json()
    doctor = doctor_response.get_json()["data"]
    assert doctor["approval_status"] == "approved"
    assert doctor["license_document_url"] == "https://example.com/license.pdf"

    login_response = client.post(
        "/api/v1/auth/login",
        json={"email": "kavin@example.com", "password": "Patient@12345"},
    )
    assert login_response.status_code == 200
    token = login_response.get_json()["data"]["access_token"]

    appointment_response = client.post(
        "/api/v1/appointments",
        json={
            "doctor_id": doctor["doctor_profile"]["id"],
            "scheduled_at": "2030-01-01T09:30:00",
            "reason": "Annual checkup",
            "symptoms": "Fatigue",
            "fee": 150,
            "payment_status": "paid",
            "payment_reference": "RCPT-1001",
        },
        headers={"Authorization": f"Bearer {token}"},
    )
    assert appointment_response.status_code == 201, appointment_response.get_json()
    appointment = appointment_response.get_json()["data"]
    assert appointment["patient_id"] == patient["user"]["patient_profile"]["id"]
    assert appointment["status"] == "requested"
    assert appointment["payment_status"] == "paid"
    assert appointment["payment_reference"] == "RCPT-1001"

    check_in_response = client.patch(
        f"/api/v1/appointments/{appointment['id']}",
        json={"status": "checked_in"},
        headers={"Authorization": f"Bearer {admin['access_token']}"},
    )
    assert check_in_response.status_code == 200, check_in_response.get_json()
    checked_in = check_in_response.get_json()["data"]
    assert checked_in["status"] == "checked_in"
    assert checked_in["checked_in_at"] is not None


def test_public_doctor_registration_requires_admin_approval(client):
    response = client.post(
        "/api/v1/auth/register",
        json={
            "email": "pendingdoctor@example.com",
            "password": "Doctor@12345",
            "full_name": "Pending Doctor",
            "role": "doctor",
            "registration_number": "TNMC-PENDING-1",
            "specialty": "Dermatology",
            "license_document_url": "https://example.com/pending-license.pdf",
            "approval_status": "approved",
            "is_active": True,
        },
    )
    assert response.status_code == 201
    payload = response.get_json()["data"]
    assert payload["requires_approval"] is True
    assert payload["user"]["approval_status"] == "pending"
    assert payload["user"]["license_document_url"] == "https://example.com/pending-license.pdf"

    login_response = client.post(
        "/api/v1/auth/login",
        json={"email": "pendingdoctor@example.com", "password": "Doctor@12345"},
    )
    assert login_response.status_code == 403


def test_assistant_returns_critical_triage_for_emergency_symptoms(client):
    patient = register(
        client,
        {
            "email": "acute@example.com",
            "password": "Patient@12345",
            "full_name": "Acute Patient",
            "role": "patient",
        },
    )
    response = client.post(
        "/api/v1/assistant/chat",
        json={"message": "I have chest pain and cannot breathe"},
        headers={"Authorization": f"Bearer {patient['access_token']}"},
    )
    assert response.status_code == 201
    payload = response.get_json()["data"]
    assert payload["risk_level"] == "critical"
    assert "108" in payload["response"]


def test_assistant_rejects_empty_messages(client):
    patient = register(
        client,
        {
            "email": "emptyassistant@example.com",
            "password": "Patient@12345",
            "full_name": "Empty Assistant",
            "role": "patient",
        },
    )
    response = client.post(
        "/api/v1/assistant/chat",
        json={"message": "   "},
        headers={"Authorization": f"Bearer {patient['access_token']}"},
    )
    assert response.status_code == 400
    assert "Message cannot be empty" in response.get_json()["message"]
