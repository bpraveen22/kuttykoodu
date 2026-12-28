import hashlib
import json
from typing import Optional
from fastapi import APIRouter, Depends, Header, HTTPException, Request, status
from sqlalchemy.orm import Session

from ..config import settings
from ..database import get_db
from ..models import Customer, Order, Payment, PaymentEvent
from ..security import get_optional_customer, rate_limit
from ..services.inventory import reserve_stock_for_order
from ..services.order_service import (
    mark_razorpay_order_failed,
    mark_razorpay_order_paid,
    record_status_history,
    serialize_order,
)
from ..services.razorpay_service import create_razorpay_order, verify_webhook_signature

router = APIRouter(prefix="/api/payments", tags=["Payments"])


@router.post("/razorpay/webhook")
async def razorpay_webhook(
    request: Request,
    x_razorpay_signature: Optional[str] = Header(default=None, alias="X-Razorpay-Signature"),
    x_razorpay_event_id: Optional[str] = Header(default=None, alias="X-Razorpay-Event-Id"),
    db: Session = Depends(get_db),
):
    """
    Authoritative Razorpay webhook endpoint.
    - Verifies X-Razorpay-Signature using raw body bytes & RAZORPAY_WEBHOOK_SECRET.
    - Deduplicates repeated webhooks via PaymentEvent.event_id.
    - Safely confirms paid orders even if customer closed browser before callback!
    """
    raw_body = await request.body()
    if not settings.RAZORPAY_WEBHOOK_SECRET:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Webhook secret is not configured.",
        )

    if not verify_webhook_signature(raw_body, x_razorpay_signature or ""):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid Razorpay webhook signature.",
        )

    try:
        body = json.loads(raw_body.decode("utf-8"))
    except Exception:
        raise HTTPException(status_code=400, detail="Malformed webhook JSON payload.")

    event_type = body.get("event", "unknown")
    event_id = x_razorpay_event_id or f"wh:{hashlib.sha256(raw_body).hexdigest()}"

    # Duplicate webhook check (idempotency)
    existing_event = db.query(PaymentEvent).filter(PaymentEvent.event_id == event_id).first()
    if existing_event:
        return {"status": "duplicate_ignored", "event_id": event_id}

    payment_entity = (body.get("payload", {}).get("payment", {}) or {}).get("entity", {}) or {}
    order_entity = (body.get("payload", {}).get("order", {}) or {}).get("entity", {}) or {}

    rzp_order_id = payment_entity.get("order_id") or order_entity.get("id")
    rzp_payment_id = payment_entity.get("id")
    order = None
    if rzp_order_id:
        order = db.query(Order).filter(Order.razorpay_order_id == rzp_order_id).first()

    event_row = PaymentEvent(
        event_id=event_id,
        event_type=event_type,
        source="webhook",
        order_id=order.id if order else None,
        razorpay_order_id=rzp_order_id,
        razorpay_payment_id=rzp_payment_id,
        signature_valid=True,
        payload_json=body,
        processed=False,
    )
    db.add(event_row)

    note = "Logged"
    if order:
        if event_type in {"payment.captured", "order.paid"} and rzp_payment_id:
            paid_amount = payment_entity.get("amount") or order_entity.get("amount_paid")
            if paid_amount is not None and int(paid_amount) != int(order.total_amount * 100):
                note = f"Amount mismatch: expected {order.total_amount * 100}, got {paid_amount}"
            else:
                newly_confirmed, msg = mark_razorpay_order_paid(
                    db=db,
                    order=order,
                    razorpay_order_id=rzp_order_id,
                    razorpay_payment_id=rzp_payment_id,
                    razorpay_signature=None,
                    source="webhook",
                )
                note = msg
                event_row.processed = True
        elif event_type == "payment.failed":
            mark_razorpay_order_failed(
                db=db,
                order=order,
                razorpay_order_id=rzp_order_id,
                razorpay_payment_id=rzp_payment_id,
                code=payment_entity.get("error_code"),
                description=payment_entity.get("error_description"),
                cancelled=False,
                source="webhook",
            )
            note = "Failure recorded and stock released"
            event_row.processed = True
        else:
            note = f"Unhandled event type '{event_type}'"
            event_row.processed = True
    else:
        note = "No matching local order found for Razorpay order ID"

    event_row.processing_note = note
    db.commit()
    return {"status": "ok", "event_id": event_id, "note": note}


@router.post(
    "/retry/{order_id}",
    dependencies=[Depends(rate_limit("payment_retry", settings.RATE_LIMIT_CHECKOUT_PER_MIN))],
)
def retry_online_payment(
    order_id: str,
    customer: Optional[Customer] = Depends(get_optional_customer),
    email: Optional[str] = None,
    db: Session = Depends(get_db),
):
    """Creates a fresh Razorpay order for an eligible pending/failed/cancelled online order."""
    order = db.query(Order).filter(Order.id == order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found.")

    # Ownership check
    if order.customer_id:
        if not customer or customer.id != order.customer_id:
            raise HTTPException(status_code=403, detail="You are not authorized to retry payment for this order.")
    elif email and email.strip().lower() != order.customer_email.lower():
        raise HTTPException(status_code=403, detail="Email does not match this order.")

    if order.payment_method != "RAZORPAY":
        raise HTTPException(status_code=400, detail="Only online Razorpay orders can retry payment.")
    if order.payment_status == "Paid":
        raise HTTPException(status_code=400, detail="This order is already paid.")
    if order.order_status == "Cancelled":
        raise HTTPException(status_code=400, detail="Cancelled orders cannot retry payment.")

    # Re-reserve stock if previously released on failure
    reserve_stock_for_order(db, order)

    rzp_order = create_razorpay_order(
        amount_inr=order.total_amount,
        receipt=f"{order.id}-R",
        notes={"order_id": order.id, "retry": "true"},
    )
    rzp_order_id = rzp_order["id"]
    order.razorpay_order_id = rzp_order_id
    order.payment_status = "Pending"

    db.add(
        Payment(
            order_id=order.id,
            method="RAZORPAY",
            status="Pending",
            amount=order.total_amount,
            amount_paise=order.total_amount * 100,
            currency="INR",
            razorpay_order_id=rzp_order_id,
            verified=False,
        )
    )
    record_status_history(
        db,
        order,
        "Pending Payment",
        note=f"Payment retry initiated ({rzp_order_id}).",
        changed_by=customer.email if customer else order.customer_email,
    )
    db.commit()
    db.refresh(order)

    return {
        "order": serialize_order(order),
        "razorpay": {
            "key_id": settings.RAZORPAY_KEY_ID,
            "razorpay_order_id": rzp_order_id,
            "amount": rzp_order.get("amount", order.total_amount * 100),
            "currency": rzp_order.get("currency", "INR"),
            "name": "KuttyKoodu",
            "description": f"Retry Payment · Order {order.id}",
            "prefill": {
                "name": order.customer_name,
                "email": order.customer_email,
                "contact": order.customer_mobile,
            },
        },
    }
