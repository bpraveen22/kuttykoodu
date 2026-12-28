from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session, joinedload

from ..database import get_db
from ..models import Customer, Order
from ..schemas import OrderCancelRequest, ReturnRequestPayload
from ..security import get_current_customer, get_optional_customer
from ..services.order_service import (
    build_invoice,
    cancel_order,
    record_status_history,
    serialize_order,
)

router = APIRouter(prefix="/api/orders", tags=["Orders"])


def _get_owned_order(db: Session, order_id: str, customer: Optional[Customer], email: Optional[str] = None) -> Order:
    order = (
        db.query(Order)
        .options(
            joinedload(Order.items),
            joinedload(Order.payments),
            joinedload(Order.status_history),
            joinedload(Order.refunds),
        )
        .filter(Order.id == order_id)
        .first()
    )
    if not order:
        raise HTTPException(status_code=404, detail="Order not found.")

    if customer and order.customer_id == customer.id:
        return order
    if customer and not order.customer_id and order.customer_email.lower() == customer.email.lower():
        return order
    if not order.customer_id and email and order.customer_email.lower() == email.strip().lower():
        return order

    raise HTTPException(status_code=403, detail="You do not have permission to view this order.")


@router.get("/my")
def list_my_orders(
    customer: Customer = Depends(get_current_customer),
    db: Session = Depends(get_db),
):
    rows = (
        db.query(Order)
        .options(
            joinedload(Order.items),
            joinedload(Order.payments),
            joinedload(Order.status_history),
            joinedload(Order.refunds),
        )
        .filter((Order.customer_id == customer.id) | (Order.customer_email == customer.email))
        .order_by(Order.created_at.desc())
        .all()
    )
    return [serialize_order(o) for o in rows]


@router.get("/lookup/{order_id}")
def lookup_order(
    order_id: str,
    email: Optional[str] = Query(default=None),
    customer: Optional[Customer] = Depends(get_optional_customer),
    db: Session = Depends(get_db),
):
    order = _get_owned_order(db, order_id, customer, email)
    return serialize_order(order)


@router.get("/{order_id}/invoice")
def get_order_invoice(
    order_id: str,
    email: Optional[str] = Query(default=None),
    customer: Optional[Customer] = Depends(get_optional_customer),
    db: Session = Depends(get_db),
):
    order = _get_owned_order(db, order_id, customer, email)
    return build_invoice(order)


@router.post("/{order_id}/cancel")
def customer_cancel_order(
    order_id: str,
    payload: OrderCancelRequest,
    email: Optional[str] = Query(default=None),
    customer: Optional[Customer] = Depends(get_optional_customer),
    db: Session = Depends(get_db),
):
    order = _get_owned_order(db, order_id, customer, email)
    actor = customer.email if customer else (email or order.customer_email)
    cancel_order(db, order, payload.reason or "Cancelled by customer", actor=actor, is_admin=False)
    db.commit()
    db.refresh(order)
    return serialize_order(order)


@router.post("/{order_id}/return")
def customer_request_return(
    order_id: str,
    payload: ReturnRequestPayload,
    customer: Customer = Depends(get_current_customer),
    db: Session = Depends(get_db),
):
    order = _get_owned_order(db, order_id, customer)
    if order.order_status != "Delivered":
        raise HTTPException(status_code=400, detail="Returns can only be requested for delivered orders.")
    order.return_reason = payload.reason.strip()
    record_status_history(
        db,
        order,
        "Return Requested",
        note=f"Return requested by customer: {order.return_reason}",
        changed_by=customer.email,
    )
    db.commit()
    db.refresh(order)
    return serialize_order(order)
