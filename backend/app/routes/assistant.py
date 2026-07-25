from flask import Blueprint
from flask_jwt_extended import jwt_required

from ..extensions import db
from ..models import AiConversation
from ..services.permissions import current_user
from ..utils.responses import json_payload, require_fields, success

bp = Blueprint("assistant", __name__)


RULES = [
    {
        "keywords": {"chest pain", "stroke", "unconscious", "severe bleeding", "cannot breathe"},
        "risk": "critical",
        "response": "This may be an emergency. Call 108 or go to the nearest emergency department now.",
        "topics": ["emergency", "triage"],
    },
    {
        "keywords": {"fever", "cough", "vomiting", "diarrhea", "infection"},
        "risk": "medium",
        "response": "Monitor temperature, drink fluids, and book a consultation if symptoms persist or worsen.",
        "topics": ["primary care", "symptoms"],
    },
    {
        "keywords": {"diabetes", "sugar", "bp", "blood pressure", "hypertension"},
        "risk": "medium",
        "response": "Track readings, take prescribed medicines, and schedule a follow-up if values stay outside your target range.",
        "topics": ["chronic care", "health tracker"],
    },
]


def triage(message):
    normalized = message.lower()
    for rule in RULES:
        if any(keyword in normalized for keyword in rule["keywords"]):
            return rule
    return {
        "risk": "low",
        "response": "Based on your note, start with self-monitoring and book a doctor appointment if symptoms continue.",
        "topics": ["general health"],
    }


@bp.post("/chat")
@jwt_required()
def chat():
    user = current_user()
    data = json_payload()
    require_fields(data, ["message"])
    if not isinstance(data["message"], str):
        raise ValueError("Message must be text")
    message = data["message"].strip()
    if not message:
        raise ValueError("Message cannot be empty")
    result = triage(message)
    response = (
        f"{result['response']} This assistant is for guidance only and does not replace a clinician."
    )
    conversation = AiConversation(
        user_id=user.id,
        message=message,
        response=response,
        risk_level=result["risk"],
        topics=result["topics"],
    )
    db.session.add(conversation)
    db.session.commit()
    return success(conversation.to_dict(), "Assistant response generated", 201)


@bp.get("/history")
@jwt_required()
def history():
    user = current_user()
    conversations = (
        AiConversation.query.filter_by(user_id=user.id)
        .order_by(AiConversation.created_at.desc())
        .limit(50)
        .all()
    )
    return success([conversation.to_dict() for conversation in conversations])
