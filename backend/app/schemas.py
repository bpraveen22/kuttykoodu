import re
from typing import Any, Optional
from pydantic import BaseModel, ConfigDict, Field, field_validator


def _clean_email(v: str) -> str:
    v = v.strip().lower()
    if not re.match(r"^[^@\s]+@[^@\s]+\.[^@\s]+$", v):
        raise ValueError("Please enter a valid email address.")
    return v


def _clean_mobile(v: str) -> str:
    digits = re.sub(r"\D", "", v or "")
    if len(digits) == 12 and digits.startswith("91"):
        digits = digits[2:]
    if not re.match(r"^[6-9]\d{9}$", digits):
        raise ValueError("Please enter a valid 10-digit Indian mobile number.")
    return digits


def _clean_pincode(v: str) -> str:
    digits = re.sub(r"\D", "", v or "")
    if not re.match(r"^\d{6}$", digits):
        raise ValueError("Please enter a valid 6-digit PIN code.")
    return digits


# ---------------------------------------------------------------------------
# Auth & Customer Schemas
# ---------------------------------------------------------------------------
class CustomerRegisterRequest(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    email: str
    password: str = Field(min_length=6, max_length=128)
    phone: Optional[str] = None

    _val_email = field_validator("email")(_clean_email)

    @field_validator("phone")
    @classmethod
    def _val_phone(cls, v):
        if v is None or not v.strip():
            return None
        return _clean_mobile(v)


class LoginRequest(BaseModel):
    email: str
    password: str = Field(min_length=1, max_length=128)

    _val_email = field_validator("email")(_clean_email)


class CustomerProfileUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=2, max_length=120)
    phone: Optional[str] = None
    journey_profile: Optional[dict[str, Any]] = None
    selected_stage: Optional[str] = None

    @field_validator("phone")
    @classmethod
    def _val_phone(cls, v):
        if v is None or not v.strip():
            return None
        return _clean_mobile(v)


class CustomerSyncRequest(BaseModel):
    """Safely migrates / syncs existing localStorage kk-state data to the backend."""
    cart: Optional[list[dict[str, Any]]] = None
    wishlist: Optional[list[str]] = None
    owned: Optional[list[str]] = None
    checked: Optional[dict[str, Any]] = None
    registry: Optional[dict[str, Any]] = None
    journey_profile: Optional[dict[str, Any]] = None
    selected_stage: Optional[str] = None


# ---------------------------------------------------------------------------
# Address Schemas
# ---------------------------------------------------------------------------
class AddressPayload(BaseModel):
    label: str = Field(default="Home", max_length=40)
    full_name: str = Field(min_length=2, max_length=120)
    mobile: str
    email: str
    apartment: str = Field(min_length=2, max_length=200)
    street: str = Field(min_length=3, max_length=255)
    landmark: Optional[str] = Field(default="", max_length=200)
    city: str = Field(min_length=2, max_length=100)
    state: str = Field(min_length=2, max_length=100)
    pincode: str
    is_default: bool = False

    _val_email = field_validator("email")(_clean_email)
    _val_mobile = field_validator("mobile")(_clean_mobile)
    _val_pin = field_validator("pincode")(_clean_pincode)


# ---------------------------------------------------------------------------
# Checkout & Payment Schemas
# ---------------------------------------------------------------------------
class CartLineInput(BaseModel):
    product_id: str = Field(min_length=1, max_length=60)
    size: str = Field(default="", max_length=40)
    qty: int = Field(ge=1, le=99)


class CheckoutAddressInput(BaseModel):
    full_name: str = Field(min_length=2, max_length=120)
    mobile: str
    email: str
    apartment: str = Field(min_length=2, max_length=200)
    street: str = Field(min_length=3, max_length=255)
    landmark: Optional[str] = Field(default="", max_length=200)
    city: str = Field(min_length=2, max_length=100)
    state: str = Field(min_length=2, max_length=100)
    pincode: str

    _val_email = field_validator("email")(_clean_email)
    _val_mobile = field_validator("mobile")(_clean_mobile)
    _val_pin = field_validator("pincode")(_clean_pincode)


class CheckoutQuoteRequest(BaseModel):
    items: list[CartLineInput] = Field(min_length=1, max_length=50)
    coupon_code: Optional[str] = None
    pincode: Optional[str] = None


class CreateOrderRequest(BaseModel):
    items: list[CartLineInput] = Field(min_length=1, max_length=50)
    address: CheckoutAddressInput
    coupon_code: Optional[str] = None
    idempotency_key: Optional[str] = Field(default=None, max_length=100)
    save_address: bool = False
    notes: Optional[str] = Field(default=None, max_length=400)


class RazorpayVerifyRequest(BaseModel):
    order_id: str = Field(min_length=4, max_length=40)
    razorpay_order_id: str = Field(min_length=4, max_length=100)
    razorpay_payment_id: str = Field(min_length=4, max_length=100)
    razorpay_signature: str = Field(min_length=8, max_length=256)


class RazorpayFailureRequest(BaseModel):
    order_id: str = Field(min_length=4, max_length=40)
    razorpay_order_id: Optional[str] = None
    razorpay_payment_id: Optional[str] = None
    code: Optional[str] = None
    description: Optional[str] = None
    cancelled: bool = False


class OrderCancelRequest(BaseModel):
    reason: Optional[str] = Field(default="Cancelled by customer", max_length=400)


class ReturnRequestPayload(BaseModel):
    reason: str = Field(min_length=4, max_length=400)


# ---------------------------------------------------------------------------
# Admin Schemas
# ---------------------------------------------------------------------------
class AdminProductCreate(BaseModel):
    id: Optional[str] = None
    name: str = Field(min_length=2, max_length=200)
    category_id: str = Field(min_length=1, max_length=60)
    description: Optional[str] = ""
    brand: str = "KuttyKoodu"
    price: int = Field(ge=1)
    original_price: Optional[int] = None
    stages: list[str] = Field(default_factory=list)
    sizes: list[str] = Field(default_factory=list)
    image_key: str = "/images/catalog/item-1.jpg"
    reusable: bool = True
    status: str = "Active"
    stock: int = Field(default=20, ge=0)
    size_stocks: Optional[dict[str, int]] = None
    low_stock_threshold: int = Field(default=8, ge=1)


class AdminProductUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=2, max_length=200)
    category_id: Optional[str] = None
    description: Optional[str] = None
    brand: Optional[str] = None
    price: Optional[int] = Field(default=None, ge=1)
    original_price: Optional[int] = Field(default=None, ge=1)
    stages: Optional[list[str]] = None
    sizes: Optional[list[str]] = None
    image_key: Optional[str] = None
    reusable: Optional[bool] = None
    status: Optional[str] = None
    is_available: Optional[bool] = None
    stock: Optional[int] = Field(default=None, ge=0)


class AdminStockAdjustRequest(BaseModel):
    product_id: str
    size: str = ""
    stock_qty: int = Field(ge=0)
    low_stock_threshold: Optional[int] = Field(default=None, ge=1)


class AdminOrderStatusUpdate(BaseModel):
    order_status: str
    note: Optional[str] = Field(default=None, max_length=400)


class AdminCodCollectRequest(BaseModel):
    note: Optional[str] = Field(default="Cash collected on delivery", max_length=300)


class AdminRefundCreateRequest(BaseModel):
    order_id: str
    amount: Optional[int] = Field(default=None, ge=1)
    reason: str = Field(min_length=3, max_length=400)
    mark_processed: bool = False


class AdminCouponCreate(BaseModel):
    code: str = Field(min_length=3, max_length=40)
    description: Optional[str] = ""
    discount_type: str = Field(pattern="^(percent|flat|shipping)$")
    discount_value: int = Field(ge=0)
    max_discount: Optional[int] = Field(default=None, ge=0)
    min_order_value: int = Field(default=0, ge=0)
    usage_limit: Optional[int] = Field(default=None, ge=1)
    first_order_only: bool = False
    is_active: bool = True


class AdminSettingsUpdate(BaseModel):
    model_config = ConfigDict(extra="allow")
    settings: dict[str, str]
