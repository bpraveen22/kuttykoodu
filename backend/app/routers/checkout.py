import hashlib
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from ..config import settings
from ..database import get_db
from ..models import Coupon, Customer, Order, OrderItem, Payment, PaymentEvent
from ..schemas import (
    CheckoutQuoteRequest,
    CreateOrderRequest,
    RazorpayFailureRequest,
    RazorpayVerifyRequest,
)
from ..security import get_optional_customer, rate_limit
from ..services.inventory import commit_stock_for_order, reserve_stock_for_order
from ..services.order_service import (
    generate_order_id,
    mark_razorpay_order_failed,
    mark_razorpay_order_paid,
    record_status_history,
    save_customer_address_if_requested,
    serialize_order,
)
from ..services.pricing import calculate_quote
from ..services.razorpay_service import (
    create_razorpay_order,
    fetch_razorpay_payment,
    verify_payment_signature,
)

router = APIRouter(prefix="/api/checkout", tags=["Checkout"])


@router.post("/quote")
def checkout_quote(
    payload: CheckoutQuoteRequest,
    customer: Optional[Customer] = Depends(get_optional_customer),
    db: Session = Depends(get_db),
):
    """Returns authoritative backend-calculated cart summary, coupon discount, delivery charge & COD eligibility."""
    items_input = [x.model_dump() for x in payload.items]
    quote = calculate_quote(
        db,
        items_input=items_input,
        coupon_code=payload.coupon_code,
        pincode=payload.pincode,
        customer_id=customer.id if customer else None,
        strict_coupon=False,
    )
    return {
        "items": quote["lines"],
        "mrp_subtotal": quote["mrp_subtotal"],
        "subtotal": quote["subtotal"],
        "product_savings": quote["product_savings"],
        "coupon_code": quote["coupon_code"],
        "coupon_discount": quote["coupon_discount"],
        "coupon_message": quote["coupon_message"],
        "coupon_error": quote["coupon_error"],
        "delivery_charge": quote["delivery_charge"],
        "free_delivery_threshold": quote["free_delivery_threshold"],
        "total_amount": quote["total_amount"],
        "cod": quote["cod"],
        "razorpay_enabled": settings.razorpay_configured,
    }


def _build_order_from_quote(
    db: Session,
    payload: CreateOrderRequest,
    quote: dict,
    customer: Optional[Customer],
    payment_method: str,
    initial_order_status: str,
    initial_payment_status: str,
) -> Order:
    addr = payload.address
    order = Order(
        id=generate_order_id(),
        customer_id=customer.id if customer else None,
        guest_email=None if customer else addr.email,
        idempotency_key=payload.idempotency_key,
        customer_name=addr.full_name.strip(),
        customer_mobile=addr.mobile,
        customer_email=addr.email,
        shipping_apartment=addr.apartment.strip(),
        shipping_street=addr.street.strip(),
        shipping_landmark=(addr.landmark or "").strip(),
        shipping_city=addr.city.strip(),
        shipping_state=addr.state.strip(),
        shipping_pincode=addr.pincode,
        mrp_subtotal=quote["mrp_subtotal"],
        subtotal=quote["subtotal"],
        product_savings=quote["product_savings"],
        coupon_code=quote["coupon_code"],
        coupon_discount=quote["coupon_discount"],
        delivery_charge=quote["delivery_charge"],
        total_amount=quote["total_amount"],
        payment_method=payment_method,
        payment_status=initial_payment_status,
        order_status=initial_order_status,
        notes=(payload.notes or "").strip() or None,
    )
    db.add(order)
    db.flush()

    for line in quote["lines"]:
        db.add(
            OrderItem(
                order_id=order.id,
                product_id=line["product_id"],
                variant_id=line["variant_id"],
                product_name=line["product_name"],
                product_image=line["product_image"],
                category_id=line["category_id"],
                size=line["size"],
                quantity=line["quantity"],
                unit_mrp=line["unit_mrp"],
                unit_price=line["unit_price"],
                line_total=line["line_total"],
                reusable=line["reusable"],
            )
        )
    db.flush()
    db.refresh(order)
    return order


@router.post(
    "/cod",
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(rate_limit("checkout_cod", settings.RATE_LIMIT_CHECKOUT_PER_MIN))],
)
def place_cod_order(
    payload: CreateOrderRequest,
    customer: Optional[Customer] = Depends(get_optional_customer),
    db: Session = Depends(get_db),
):
    """Places a Cash on Delivery order immediately (no Razorpay required)."""
    # Idempotency check against duplicate button clicks
    if payload.idempotency_key:
        existing = db.query(Order).filter(Order.idempotency_key == payload.idempotency_key).first()
        if existing:
            return {"order": serialize_order(existing), "duplicate": True}

    quote = calculate_quote(
        db,
        items_input=[x.model_dump() for x in payload.items],
        coupon_code=payload.coupon_code,
        pincode=payload.address.pincode,
        customer_id=customer.id if customer else None,
        strict_coupon=True,
    )

    if not quote["cod"]["eligible"]:
        raise HTTPException(status_code=400, detail=quote["cod"]["reason"])

    order = _build_order_from_quote(
        db,
        payload=payload,
        quote=quote,
        customer=customer,
        payment_method="COD",
        initial_order_status="Confirmed",
        initial_payment_status="Pending",
    )

    # Deduct stock immediately for confirmed COD order
    commit_stock_for_order(db, order)

    # Increment coupon usage
    if order.coupon_code:
        coupon = db.query(Coupon).filter(Coupon.code == order.coupon_code).first()
        if coupon:
            coupon.usage_count = (coupon.usage_count or 0) + 1

    # Record pending COD payment entry
    db.add(
        Payment(
            order_id=order.id,
            method="COD",
            status="Pending",
            amount=order.total_amount,
            amount_paise=order.total_amount * 100,
            currency="INR",
            verified=False,
        )
    )

    record_status_history(
        db,
        order,
        "Confirmed",
        note=f"COD order confirmed. ₹{order.total_amount:,} payable on delivery.",
        changed_by=customer.email if customer else payload.address.email,
    )

    if payload.save_address and customer:
        save_customer_address_if_requested(db, customer, payload.address.model_dump())

    if customer:
        owned = set(customer.owned_json or [])
        for it in order.items:
            if it.reusable:
                owned.add(it.product_id)
        customer.owned_json = list(owned)
        customer.cart_json = []

    db.commit()
    db.refresh(order)
    return {"order": serialize_order(order), "duplicate": False}


@router.post(
    "/razorpay/order",
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(rate_limit("checkout_rzp_order", settings.RATE_LIMIT_CHECKOUT_PER_MIN))],
)
def create_online_checkout_order(
    payload: CreateOrderRequest,
    customer: Optional[Customer] = Depends(get_optional_customer),
    db: Session = Depends(get_db),
):
    """
    Step 1 of Razorpay Standard Checkout:
    1. Validates cart items & stock.
    2. Computes authoritative total on backend.
    3. Creates pending Order & reserves inventory.
    4. Creates real Razorpay Order via Orders API (Test Mode).
    5. Returns public key_id + razorpay_order_id (NEVER key_secret).
    """
    # Check Razorpay configuration BEFORE reserving stock
    if not settings.razorpay_configured:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=(
                "Online payment (Razorpay Test Mode) is not configured yet on the backend. "
                "Add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET to backend/.env and restart FastAPI, "
                "or select Cash on Delivery."
            ),
        )

    if payload.idempotency_key:
        existing = db.query(Order).filter(Order.idempotency_key == payload.idempotency_key).first()
        if existing:
            return {
                "order": serialize_order(existing),
                "razorpay": {
                    "key_id": settings.RAZORPAY_KEY_ID,
                    "razorpay_order_id": existing.razorpay_order_id,
                    "amount": existing.total_amount * 100,
                    "currency": "INR",
                    "name": "KuttyKoodu",
                    "description": f"Order {existing.id}",
                    "prefill": {
                        "name": existing.customer_name,
                        "email": existing.customer_email,
                        "contact": existing.customer_mobile,
                    },
                },
                "duplicate": True,
            }

    quote = calculate_quote(
        db,
        items_input=[x.model_dump() for x in payload.items],
        coupon_code=payload.coupon_code,
        pincode=payload.address.pincode,
        customer_id=customer.id if customer else None,
        strict_coupon=True,
    )

    order = _build_order_from_quote(
        db,
        payload=payload,
        quote=quote,
        customer=customer,
        payment_method="RAZORPAY",
        initial_order_status="Pending Payment",
        initial_payment_status="Pending",
    )

    # Reserve stock to prevent overselling during payment
    reserve_stock_for_order(db, order)

    # Create real Razorpay Order (raises 502 if Razorpay API rejects/fails)
    try:
        rzp_order = create_razorpay_order(
            amount_inr=order.total_amount,
            receipt=order.id,
            notes={
                "order_id": order.id,
                "customer_email": order.customer_email,
                "source": "kuttykoodu-web",
            },
        )
    except HTTPException:
        db.rollback()
        raise

    rzp_order_id = rzp_order["id"]
    order.razorpay_order_id = rzp_order_id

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
        note=f"Razorpay order created ({rzp_order_id}). Awaiting payment confirmation.",
        changed_by=customer.email if customer else payload.address.email,
    )

    if payload.save_address and customer:
        save_customer_address_if_requested(db, customer, payload.address.model_dump())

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
            "description": f"Order {order.id}",
            "prefill": {
                "name": order.customer_name,
                "email": order.customer_email,
                "contact": order.customer_mobile,
            },
        },
        "duplicate": False,
    }


@router.post(
    "/razorpay/verify",
    dependencies=[Depends(rate_limit("checkout_rzp_verify", settings.RATE_LIMIT_CHECKOUT_PER_MIN))],
)
def verify_razorpay_callback(
    payload: RazorpayVerifyRequest,
    db: Session = Depends(get_db),
):
    """
    Step 2 of Razorpay Standard Checkout:
    Verifies HMAC-SHA256 signature on backend, confirms payment status,
    idempotently records Paid status & deducts inventory.
    NEVER marks an order paid from frontend alone!
    """
    order = db.query(Order).filter(Order.id == payload.order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found.")

    if order.razorpay_order_id and order.razorpay_order_id != payload.razorpay_order_id:
        raise HTTPException(status_code=400, detail="Razorpay order ID mismatch.")

    # Idempotency event key for callback
    event_id = f"callback:{payload.razorpay_payment_id}"
    sig_valid = verify_payment_signature(
        payload.razorpay_order_id,
        payload.razorpay_payment_id,
        payload.razorpay_signature,
    )

    if not sig_valid:
        db.add(
            PaymentEvent(
                event_id=f"invalid:{hashlib.sha256(f'{event_id}:{payload.razorpay_signature}'.encode()).hexdigest()[:24]}",
                event_type="callback.signature_invalid",
                source="callback",
                order_id=order.id,
                razorpay_order_id=payload.razorpay_order_id,
                razorpay_payment_id=payload.razorpay_payment_id,
                signature_valid=False,
                payload_json=payload.model_dump(),
                processed=False,
                processing_note="Invalid Razorpay HMAC-SHA256 signature",
            )
        )
        db.commit()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Payment signature verification failed. Order has not been marked as paid.",
        )

    # Confirm actual payment status with Razorpay API when possible
    remote_payment = fetch_razorpay_payment(payload.razorpay_payment_id)
    if remote_payment:
        r_status = remote_payment.get("status")
        r_amount = remote_payment.get("amount")
        if r_amount is not None and int(r_amount) != int(order.total_amount * 100):
            raise HTTPException(
                status_code=400,
                detail="Verified payment amount does not match the order total.",
            )
        if r_status not in {"captured", "authorized"}:
            raise HTTPException(
                status_code=400,
                detail=f"Razorpay reports payment status '{r_status}', not completed.",
            )

    newly_confirmed, msg = mark_razorpay_order_paid(
        db=db,
        order=order,
        razorpay_order_id=payload.razorpay_order_id,
        razorpay_payment_id=payload.razorpay_payment_id,
        razorpay_signature=payload.razorpay_signature,
        source="callback",
    )

    if not db.query(PaymentEvent).filter(PaymentEvent.event_id == event_id).first():
        db.add(
            PaymentEvent(
                event_id=event_id,
                event_type="payment.verified",
                source="callback",
                order_id=order.id,
                razorpay_order_id=payload.razorpay_order_id,
                razorpay_payment_id=payload.razorpay_payment_id,
                signature_valid=True,
                payload_json={
                    "order_id": order.id,
                    "razorpay_order_id": payload.razorpay_order_id,
                    "razorpay_payment_id": payload.razorpay_payment_id,
                    "remote_status": remote_payment.get("status") if remote_payment else "signature_only",
                },
                processed=True,
                processing_note=msg,
            )
        )

    db.commit()
    db.refresh(order)
    return {
        "verified": True,
        "newly_confirmed": newly_confirmed,
        "message": msg,
        "order": serialize_order(order),
    }


@router.post("/razorpay/failure")
def report_razorpay_failure(
    payload: RazorpayFailureRequest,
    db: Session = Depends(get_db),
):
    """Records a failed, cancelled, or popup-closed payment and safely releases reserved stock."""
    order = db.query(Order).filter(Order.id == payload.order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found.")
    if order.payment_status == "Paid":
        return {"order": serialize_order(order), "message": "Order is already paid."}

    mark_razorpay_order_failed(
        db=db,
        order=order,
        razorpay_order_id=payload.razorpay_order_id,
        razorpay_payment_id=payload.razorpay_payment_id,
        code=payload.code,
        description=payload.description,
        cancelled=payload.cancelled,
        source="callback",
    )
    db.commit()
    db.refresh(order)
    return {
        "order": serialize_order(order),
        "message": "Payment status recorded. Reserved stock has been released so you can retry anytime.",
    }
