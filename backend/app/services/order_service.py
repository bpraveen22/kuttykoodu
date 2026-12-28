import secrets
from datetime import datetime, timezone
from typing import Optional
from fastapi import HTTPException
from sqlalchemy.orm import Session

from ..models import (
    Coupon,
    Customer,
    CustomerAddress,
    Order,
    OrderItem,
    OrderStatusHistory,
    Payment,
    PaymentEvent,
    RefundRecord,
)
from .inventory import (
    commit_stock_for_order,
    release_reserved_stock_for_order,
    restore_stock_for_cancelled_order,
)


def utcnow():
    return datetime.now(timezone.utc)


def generate_order_id() -> str:
    date_part = utcnow().strftime("%Y%m%d")
    rand_part = secrets.token_hex(3).upper()
    return f"KK-{date_part}-{rand_part}"


def record_status_history(
    db: Session,
    order: Order,
    to_status: str,
    note: str = "",
    changed_by: str = "system",
):
    prev = order.order_status if order.order_status != to_status else None
    order.order_status = to_status
    order.updated_at = utcnow()
    entry = OrderStatusHistory(
        order_id=order.id,
        from_status=prev,
        to_status=to_status,
        note=note,
        changed_by=changed_by,
    )
    db.add(entry)


def save_customer_address_if_requested(db: Session, customer: Optional[Customer], address_data: dict):
    if not customer:
        return
    # Avoid duplicating identical address
    existing = (
        db.query(CustomerAddress)
        .filter(
            CustomerAddress.customer_id == customer.id,
            CustomerAddress.apartment == address_data["apartment"],
            CustomerAddress.street == address_data["street"],
            CustomerAddress.pincode == address_data["pincode"],
        )
        .first()
    )
    if existing:
        return
    has_any = db.query(CustomerAddress).filter(CustomerAddress.customer_id == customer.id).count() > 0
    addr = CustomerAddress(
        customer_id=customer.id,
        label="Home",
        full_name=address_data["full_name"],
        mobile=address_data["mobile"],
        email=address_data["email"],
        apartment=address_data["apartment"],
        street=address_data["street"],
        landmark=address_data.get("landmark") or "",
        city=address_data["city"],
        state=address_data["state"],
        pincode=address_data["pincode"],
        is_default=not has_any,
    )
    db.add(addr)


def serialize_order(order: Order, include_events: bool = False) -> dict:
    payments = [
        {
            "id": p.id,
            "method": p.method,
            "status": p.status,
            "amount": p.amount,
            "currency": p.currency,
            "razorpay_order_id": p.razorpay_order_id,
            "razorpay_payment_id": p.razorpay_payment_id,
            "verified": p.verified,
            "failure_code": p.failure_code,
            "failure_description": p.failure_description,
            "collected_by": p.collected_by,
            "paid_at": p.paid_at.isoformat() if p.paid_at else None,
            "created_at": p.created_at.isoformat() if p.created_at else None,
        }
        for p in sorted(order.payments, key=lambda x: x.created_at or utcnow(), reverse=True)
    ]
    items = [
        {
            "id": it.id,
            "product_id": it.product_id,
            "product_name": it.product_name,
            "product_image": it.product_image,
            "category_id": it.category_id,
            "size": it.size,
            "quantity": it.quantity,
            "unit_mrp": it.unit_mrp,
            "unit_price": it.unit_price,
            "line_total": it.line_total,
            "reusable": it.reusable,
        }
        for it in order.items
    ]
    history = [
        {
            "id": h.id,
            "from_status": h.from_status,
            "to_status": h.to_status,
            "note": h.note,
            "changed_by": h.changed_by,
            "created_at": h.created_at.isoformat() if h.created_at else None,
        }
        for h in order.status_history
    ]
    refunds = [
        {
            "id": r.id,
            "razorpay_refund_id": r.razorpay_refund_id,
            "amount": r.amount,
            "reason": r.reason,
            "status": r.status,
            "processed_by": r.processed_by,
            "processed_at": r.processed_at.isoformat() if r.processed_at else None,
            "created_at": r.created_at.isoformat() if r.created_at else None,
        }
        for r in order.refunds
    ]

    can_cancel = order.order_status in {"Pending Payment", "Confirmed", "Processing"}
    can_retry_payment = (
        order.payment_method == "RAZORPAY"
        and order.payment_status in {"Pending", "Failed", "Cancelled"}
        and order.order_status != "Cancelled"
    )
    can_request_return = order.order_status == "Delivered"

    return {
        "id": order.id,
        "customer_id": order.customer_id,
        "customer_name": order.customer_name,
        "customer_mobile": order.customer_mobile,
        "customer_email": order.customer_email,
        "address": {
            "full_name": order.customer_name,
            "mobile": order.customer_mobile,
            "email": order.customer_email,
            "apartment": order.shipping_apartment,
            "street": order.shipping_street,
            "landmark": order.shipping_landmark or "",
            "city": order.shipping_city,
            "state": order.shipping_state,
            "pincode": order.shipping_pincode,
        },
        "mrp_subtotal": order.mrp_subtotal,
        "subtotal": order.subtotal,
        "product_savings": order.product_savings,
        "coupon_code": order.coupon_code,
        "coupon_discount": order.coupon_discount,
        "delivery_charge": order.delivery_charge,
        "total_amount": order.total_amount,
        "payment_method": order.payment_method,
        "payment_status": order.payment_status,
        "order_status": order.order_status,
        "razorpay_order_id": order.razorpay_order_id,
        "cod_collected_at": order.cod_collected_at.isoformat() if order.cod_collected_at else None,
        "cod_collected_by": order.cod_collected_by,
        "cancel_reason": order.cancel_reason,
        "return_reason": order.return_reason,
        "notes": order.notes,
        "items": items,
        "payments": payments,
        "status_history": history,
        "refunds": refunds,
        "can_cancel": can_cancel,
        "can_retry_payment": can_retry_payment,
        "can_request_return": can_request_return,
        "created_at": order.created_at.isoformat() if order.created_at else None,
        "updated_at": order.updated_at.isoformat() if order.updated_at else None,
    }


def mark_razorpay_order_paid(
    db: Session,
    order: Order,
    razorpay_order_id: str,
    razorpay_payment_id: str,
    razorpay_signature: Optional[str],
    source: str = "callback",
) -> tuple[bool, str]:
    """
    Idempotently marks a Razorpay order as Paid, commits reserved inventory,
    increments coupon usage (once), and records order status history.
    Returns (newly_confirmed, message).
    """
    # Already confirmed & paid with this payment ID? Return idempotent success.
    existing_paid = (
        db.query(Payment)
        .filter(Payment.razorpay_payment_id == razorpay_payment_id, Payment.verified.is_(True))
        .first()
    )
    if existing_paid and order.payment_status == "Paid":
        return False, "Payment already verified and order confirmed."

    if order.payment_status == "Paid" and order.inventory_deducted:
        return False, "Order is already paid and confirmed."

    # Record/update payment row
    payment = (
        db.query(Payment)
        .filter(Payment.order_id == order.id, Payment.razorpay_order_id == razorpay_order_id)
        .order_by(Payment.created_at.desc())
        .first()
    )
    now = utcnow()
    if payment:
        payment.razorpay_payment_id = razorpay_payment_id
        if razorpay_signature:
            payment.razorpay_signature = razorpay_signature
        payment.status = "Paid"
        payment.verified = True
        payment.paid_at = now
        payment.failure_code = None
        payment.failure_description = None
    else:
        payment = Payment(
            order_id=order.id,
            method="RAZORPAY",
            status="Paid",
            amount=order.total_amount,
            amount_paise=order.total_amount * 100,
            currency="INR",
            razorpay_order_id=razorpay_order_id,
            razorpay_payment_id=razorpay_payment_id,
            razorpay_signature=razorpay_signature,
            verified=True,
            paid_at=now,
        )
        db.add(payment)

    # Atomically convert reserved stock -> deducted stock
    commit_stock_for_order(db, order)

    # Increment coupon usage once
    if order.coupon_code:
        coupon = db.query(Coupon).filter(Coupon.code == order.coupon_code).first()
        if coupon:
            coupon.usage_count = (coupon.usage_count or 0) + 1

    order.payment_status = "Paid"
    order.razorpay_order_id = razorpay_order_id
    record_status_history(
        db,
        order,
        "Confirmed",
        note=f"Online payment verified ({source}) · Payment ID: {razorpay_payment_id}",
        changed_by=f"razorpay:{source}",
    )

    # Add reusable items to customer's owned list automatically
    if order.customer_id:
        customer = db.query(Customer).filter(Customer.id == order.customer_id).first()
        if customer:
            owned = set(customer.owned_json or [])
            for it in order.items:
                if it.reusable:
                    owned.add(it.product_id)
            customer.owned_json = list(owned)
            customer.cart_json = []

    return True, "Payment verified and order confirmed!"


def mark_razorpay_order_failed(
    db: Session,
    order: Order,
    razorpay_order_id: Optional[str],
    razorpay_payment_id: Optional[str],
    code: Optional[str],
    description: Optional[str],
    cancelled: bool = False,
    source: str = "callback",
):
    if order.payment_status == "Paid":
        return  # Never downgrade an already-paid order!

    new_pay_status = "Cancelled" if cancelled else "Failed"
    order.payment_status = new_pay_status

    payment = (
        db.query(Payment)
        .filter(Payment.order_id == order.id)
        .order_by(Payment.created_at.desc())
        .first()
    )
    if payment and payment.status != "Paid":
        if razorpay_payment_id:
            # Avoid unique constraint collision
            dup = db.query(Payment).filter(Payment.razorpay_payment_id == razorpay_payment_id).first()
            if not dup or dup.id == payment.id:
                payment.razorpay_payment_id = razorpay_payment_id
        payment.status = new_pay_status
        payment.failure_code = code or ("USER_CANCELLED" if cancelled else "PAYMENT_FAILED")
        payment.failure_description = description or (
            "Payment popup closed or cancelled by customer." if cancelled else "Payment could not be completed."
        )

    # Release reserved stock so other customers aren't blocked
    release_reserved_stock_for_order(db, order)
    record_status_history(
        db,
        order,
        "Pending Payment",
        note=f"Payment {new_pay_status.lower()} ({source}): {description or code or 'No details'}",
        changed_by=f"razorpay:{source}",
    )


def build_invoice(order: Order) -> dict:
    return {
        "invoice_number": f"INV-{order.id}",
        "order_id": order.id,
        "invoice_date": (order.created_at or utcnow()).isoformat(),
        "seller": {
            "name": "KuttyKoodu",
            "tagline": "From Bump to Little Steps",
            "address": "12, Nest Avenue, Anna Nagar, Chennai, Tamil Nadu 600040",
            "email": "care@kuttykoodu.com",
            "phone": "+91 98765 43210",
        },
        "buyer": {
            "name": order.customer_name,
            "mobile": order.customer_mobile,
            "email": order.customer_email,
            "address": ", ".join(
                p for p in [
                    order.shipping_apartment,
                    order.shipping_street,
                    order.shipping_landmark,
                    f"{order.shipping_city}, {order.shipping_state} - {order.shipping_pincode}",
                ] if p
            ),
        },
        "items": [
            {
                "product_name": it.product_name,
                "size": it.size or "Standard",
                "quantity": it.quantity,
                "unit_mrp": it.unit_mrp,
                "unit_price": it.unit_price,
                "line_total": it.line_total,
            }
            for it in order.items
        ],
        "mrp_subtotal": order.mrp_subtotal,
        "subtotal": order.subtotal,
        "product_savings": order.product_savings,
        "coupon_code": order.coupon_code,
        "coupon_discount": order.coupon_discount,
        "delivery_charge": order.delivery_charge,
        "total_amount": order.total_amount,
        "payment_method": order.payment_method,
        "payment_status": order.payment_status,
        "order_status": order.order_status,
        "razorpay_payment_id": next(
            (p.razorpay_payment_id for p in order.payments if p.status == "Paid" and p.razorpay_payment_id),
            None,
        ),
    }


def cancel_order(db: Session, order: Order, reason: str, actor: str, is_admin: bool = False):
    allowed = {"Pending Payment", "Confirmed", "Processing"} if not is_admin else {
        "Pending Payment", "Confirmed", "Processing", "Packed", "Shipped"
    }
    if order.order_status not in allowed:
        raise HTTPException(
            status_code=400,
            detail=f"Orders in '{order.order_status}' status cannot be cancelled.",
        )

    restore_stock_for_cancelled_order(db, order)
    order.cancel_reason = reason

    if order.payment_status == "Paid":
        order.payment_status = "Refund Pending"
        refund = RefundRecord(
            order_id=order.id,
            amount=order.total_amount,
            reason=f"Auto-created on cancellation: {reason}",
            status="Pending",
        )
        db.add(refund)
        record_status_history(db, order, "Cancelled", note=f"{reason}. Refund pending.", changed_by=actor)
    else:
        if order.payment_method == "COD":
            order.payment_status = "Cancelled"
        elif order.payment_status == "Pending":
            order.payment_status = "Cancelled"
        record_status_history(db, order, "Cancelled", note=reason, changed_by=actor)
