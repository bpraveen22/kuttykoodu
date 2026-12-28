import hashlib
import hmac
from typing import Any, Optional
from fastapi import HTTPException, status

try:
    import razorpay
except ImportError:
    razorpay = None

from ..config import settings


def get_razorpay_client():
    if not settings.razorpay_configured:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=(
                "Razorpay Test Mode credentials are not configured on the server yet. "
                "Please set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in backend/.env and restart FastAPI. "
                "You can also choose Cash on Delivery to complete your order."
            ),
        )
    if razorpay is None:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Razorpay SDK is not installed on the server.",
        )
    return razorpay.Client(auth=(settings.RAZORPAY_KEY_ID, settings.RAZORPAY_KEY_SECRET))


def create_razorpay_order(amount_inr: int, receipt: str, notes: Optional[dict[str, str]] = None) -> dict[str, Any]:
    """Creates a real Razorpay Order via Razorpay Orders API (Test Mode when rzp_test_* keys are set)."""
    client = get_razorpay_client()
    amount_paise = int(amount_inr) * 100
    payload = {
        "amount": amount_paise,
        "currency": "INR",
        "receipt": receipt[:40],
        "payment_capture": 1,
        "notes": notes or {},
    }
    try:
        rzp_order = client.order.create(data=payload)
        return rzp_order
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Could not initialize Razorpay order: {exc}",
        )


def verify_payment_signature(razorpay_order_id: str, razorpay_payment_id: str, razorpay_signature: str) -> bool:
    """Constant-time HMAC-SHA256 verification of Razorpay checkout payment signature."""
    if not settings.RAZORPAY_KEY_SECRET:
        return False
    body = f"{razorpay_order_id}|{razorpay_payment_id}".encode("utf-8")
    expected = hmac.new(
        settings.RAZORPAY_KEY_SECRET.encode("utf-8"),
        body,
        hashlib.sha256,
    ).hexdigest()
    return hmac.compare_digest(expected, razorpay_signature or "")


def fetch_razorpay_payment(razorpay_payment_id: str) -> Optional[dict[str, Any]]:
    """Fetches authoritative payment status from Razorpay API to confirm capture/authorization."""
    if not settings.razorpay_configured or razorpay is None:
        return None
    try:
        client = razorpay.Client(auth=(settings.RAZORPAY_KEY_ID, settings.RAZORPAY_KEY_SECRET))
        return client.payment.fetch(razorpay_payment_id)
    except Exception:
        return None


def verify_webhook_signature(raw_body: bytes, signature_header: str) -> bool:
    """Constant-time HMAC-SHA256 verification of Razorpay webhook raw body."""
    if not settings.RAZORPAY_WEBHOOK_SECRET or not signature_header:
        return False
    expected = hmac.new(
        settings.RAZORPAY_WEBHOOK_SECRET.encode("utf-8"),
        raw_body,
        hashlib.sha256,
    ).hexdigest()
    return hmac.compare_digest(expected, signature_header.strip())


def create_razorpay_refund(razorpay_payment_id: str, amount_inr: int, notes: Optional[dict[str, str]] = None) -> dict[str, Any]:
    client = get_razorpay_client()
    return client.payment.refund(
        razorpay_payment_id,
        {
            "amount": int(amount_inr) * 100,
            "notes": notes or {},
        },
    )
