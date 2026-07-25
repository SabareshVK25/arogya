from decimal import Decimal

from flask import Blueprint, abort
from flask_jwt_extended import jwt_required

from ..extensions import db
from ..models import PharmacyItem, PharmacyOrder, Prescription
from ..services.permissions import current_user, hospital_ids_for_user
from ..utils.responses import json_payload, require_fields, success

bp = Blueprint("pharmacy", __name__)


def order_visible_to_user(order, user):
    if user.role == "admin":
        return True
    if user.role == "patient" and user.patient_profile:
        return order.patient_id == user.patient_profile.id
    if user.role == "hospital":
        owned = set(hospital_ids_for_user(user))
        return any(item.get("hospital_id") in owned for item in order.items)
    return False


@bp.get("/items")
@jwt_required(optional=True)
def list_items():
    items = PharmacyItem.query.order_by(PharmacyItem.name.asc()).all()
    return success([item.to_dict() for item in items])


@bp.post("/items")
@jwt_required()
def create_item():
    user = current_user()
    if user.role not in {"admin", "hospital"}:
        abort(403, description="Only hospitals and admins can manage pharmacy stock")
    data = json_payload()
    require_fields(data, ["name", "price"])
    hospital_id = data.get("hospital_id")
    if user.role == "hospital":
        owned = hospital_ids_for_user(user)
        hospital_id = hospital_id or (owned[0] if owned else None)
        if hospital_id not in owned:
            abort(403, description="Hospital does not own this pharmacy item")
    item = PharmacyItem(
        hospital_id=hospital_id,
        name=data["name"],
        generic_name=data.get("generic_name"),
        category=data.get("category"),
        stock=int(data.get("stock") or 0),
        price=data["price"],
        requires_prescription=bool(data.get("requires_prescription", False)),
    )
    db.session.add(item)
    db.session.commit()
    return success(item.to_dict(), "Pharmacy item created", 201)


@bp.patch("/items/<int:item_id>")
@jwt_required()
def update_item(item_id):
    user = current_user()
    item = db.session.get(PharmacyItem, item_id) or abort(404, description="Pharmacy item not found")
    if user.role == "hospital" and item.hospital_id not in hospital_ids_for_user(user):
        abort(403, description="You cannot update this item")
    if user.role not in {"admin", "hospital"}:
        abort(403, description="You cannot update this item")
    data = json_payload()
    for field in (
        "name",
        "generic_name",
        "category",
        "stock",
        "price",
        "requires_prescription",
        "hospital_id",
    ):
        if field in data:
            setattr(item, field, data[field])
    db.session.commit()
    return success(item.to_dict(), "Pharmacy item updated")


@bp.delete("/items/<int:item_id>")
@jwt_required()
def delete_item(item_id):
    user = current_user()
    item = db.session.get(PharmacyItem, item_id) or abort(404, description="Pharmacy item not found")
    if user.role == "hospital" and item.hospital_id not in hospital_ids_for_user(user):
        abort(403, description="You cannot delete this item")
    if user.role not in {"admin", "hospital"}:
        abort(403, description="You cannot delete this item")
    db.session.delete(item)
    db.session.commit()
    return success({"id": item_id}, "Pharmacy item deleted")


@bp.get("/orders")
@jwt_required()
def list_orders():
    user = current_user()
    orders = [order for order in PharmacyOrder.query.order_by(PharmacyOrder.created_at.desc()).all() if order_visible_to_user(order, user)]
    return success([order.to_dict() for order in orders])


@bp.post("/orders")
@jwt_required()
def create_order():
    user = current_user()
    if user.role != "patient" or not user.patient_profile:
        abort(403, description="Only patients can place pharmacy orders")
    data = json_payload()
    require_fields(data, ["items", "delivery_address"])
    if not isinstance(data["items"], list) or not data["items"]:
        raise ValueError("items must be a non-empty list")
    prescription_id = data.get("prescription_id")
    if prescription_id:
        prescription = db.session.get(Prescription, int(prescription_id)) or abort(
            404, description="Prescription not found"
        )
        if prescription.patient_id != user.patient_profile.id:
            abort(403, description="Prescription does not belong to this patient")

    total = Decimal("0")
    order_items = []
    for line in data["items"]:
        require_fields(line, ["item_id", "quantity"])
        item = db.session.get(PharmacyItem, int(line["item_id"])) or abort(
            404, description="Pharmacy item not found"
        )
        quantity = int(line["quantity"])
        if quantity <= 0:
            raise ValueError("Order quantity must be greater than zero")
        if item.stock < quantity:
            raise ValueError(f"Insufficient stock for {item.name}")
        if item.requires_prescription and not prescription_id:
            raise ValueError(f"{item.name} requires a prescription")
        item.stock -= quantity
        line_total = item.price * quantity
        total += line_total
        order_items.append(
            {
                "item_id": item.id,
                "name": item.name,
                "hospital_id": item.hospital_id,
                "quantity": quantity,
                "unit_price": float(item.price),
                "line_total": float(line_total),
            }
        )
    order = PharmacyOrder(
        patient_id=user.patient_profile.id,
        prescription_id=prescription_id,
        total_amount=total,
        delivery_address=data["delivery_address"],
        items=order_items,
    )
    db.session.add(order)
    db.session.commit()
    return success(order.to_dict(), "Pharmacy order placed", 201)


@bp.patch("/orders/<int:order_id>")
@jwt_required()
def update_order(order_id):
    user = current_user()
    order = db.session.get(PharmacyOrder, order_id) or abort(404, description="Pharmacy order not found")
    if not order_visible_to_user(order, user):
        abort(403, description="You cannot update this order")
    data = json_payload()
    if user.role == "patient" and data.get("status") != "cancelled":
        abort(403, description="Patients can only cancel orders")
    if "status" in data:
        order.status = data["status"]
    if "delivery_address" in data and user.role == "patient":
        order.delivery_address = data["delivery_address"]
    db.session.commit()
    return success(order.to_dict(), "Pharmacy order updated")
