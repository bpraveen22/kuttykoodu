from datetime import datetime, timezone
from sqlalchemy import (
    Boolean,
    Column,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    JSON,
    String,
    Text,
    UniqueConstraint,
    Index,
)
from sqlalchemy.orm import relationship
from .database import Base


def utcnow():
    return datetime.now(timezone.utc)


# Allowed order statuses (exact list from spec)
ORDER_STATUSES = [
    "Pending Payment",
    "Confirmed",
    "Processing",
    "Packed",
    "Shipped",
    "Out for Delivery",
    "Delivered",
    "Cancelled",
    "Return Requested",
    "Returned",
    "Refund Pending",
    "Refunded",
]

PAYMENT_STATUSES = ["Pending", "Paid", "Failed", "Cancelled", "Refund Pending", "Refunded"]
PAYMENT_METHODS = ["RAZORPAY", "COD"]


class Customer(Base):
    __tablename__ = "customers"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(120), nullable=False)
    email = Column(String(160), unique=True, index=True, nullable=False)
    phone = Column(String(20), nullable=True)
    password_hash = Column(String(256), nullable=False)
    is_active = Column(Boolean, default=True, nullable=False)
    # Persisted customer journey & shopping preferences (migrated from localStorage kk-state)
    journey_profile = Column(JSON, nullable=True)
    selected_stage = Column(String(60), nullable=True)
    cart_json = Column(JSON, default=list)
    wishlist_json = Column(JSON, default=list)
    owned_json = Column(JSON, default=list)
    checked_json = Column(JSON, default=dict)
    registry_json = Column(JSON, default=dict)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    addresses = relationship("CustomerAddress", back_populates="customer", cascade="all, delete-orphan")
    orders = relationship("Order", back_populates="customer")


class AdminUser(Base):
    __tablename__ = "admin_users"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(120), nullable=False)
    email = Column(String(160), unique=True, index=True, nullable=False)
    password_hash = Column(String(256), nullable=False)
    role = Column(String(60), default="Super Admin", nullable=False)
    is_active = Column(Boolean, default=True, nullable=False)
    last_login_at = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)


class Category(Base):
    __tablename__ = "categories"

    id = Column(String(60), primary_key=True)  # e.g. 'maternity', 'newborn'
    name = Column(String(120), nullable=False)
    description = Column(Text, nullable=True)
    image_key = Column(String(255), nullable=True)
    sort_order = Column(Integer, default=0, nullable=False)
    is_active = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    products = relationship("Product", back_populates="category_rel")


class Product(Base):
    __tablename__ = "products"

    # Preserves existing catalog string IDs ('1'..'64')
    id = Column(String(60), primary_key=True)
    sku = Column(String(60), unique=True, index=True, nullable=False)
    name = Column(String(200), nullable=False, index=True)
    category_id = Column(String(60), ForeignKey("categories.id"), nullable=False, index=True)
    description = Column(Text, nullable=True)
    details_json = Column(JSON, default=list)
    brand = Column(String(120), default="KuttyKoodu", nullable=False)
    price = Column(Integer, nullable=False)  # Authoritative INR selling price (whole rupees)
    original_price = Column(Integer, nullable=False)  # MRP in INR
    stages_json = Column(JSON, default=list)
    sizes_json = Column(JSON, default=list)
    image_key = Column(String(255), nullable=False)
    reusable = Column(Boolean, default=True, nullable=False)
    rating = Column(Float, default=4.8, nullable=False)
    reviews_count = Column(Integer, default=0, nullable=False)
    is_available = Column(Boolean, default=True, nullable=False)
    status = Column(String(40), default="Active", nullable=False)  # Active, Draft, Out of Stock
    created_rank = Column(Integer, default=0, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    category_rel = relationship("Category", back_populates="products")
    variants = relationship("ProductVariant", back_populates="product", cascade="all, delete-orphan")
    inventory_records = relationship("ProductInventory", back_populates="product", cascade="all, delete-orphan")


class ProductVariant(Base):
    __tablename__ = "product_variants"
    __table_args__ = (
        UniqueConstraint("product_id", "size", name="uq_product_variant_size"),
    )

    id = Column(Integer, primary_key=True, index=True)
    product_id = Column(String(60), ForeignKey("products.id", ondelete="CASCADE"), nullable=False, index=True)
    size = Column(String(40), nullable=False, default="")  # "" represents default single-size item
    sku = Column(String(80), unique=True, index=True, nullable=False)
    price_override = Column(Integer, nullable=True)  # Optional override; null uses Product.price
    is_active = Column(Boolean, default=True, nullable=False)

    product = relationship("Product", back_populates="variants")
    inventory = relationship("ProductInventory", back_populates="variant", uselist=False, cascade="all, delete-orphan")


class ProductInventory(Base):
    __tablename__ = "product_inventory"
    __table_args__ = (
        UniqueConstraint("variant_id", name="uq_inventory_variant"),
    )

    id = Column(Integer, primary_key=True, index=True)
    product_id = Column(String(60), ForeignKey("products.id", ondelete="CASCADE"), nullable=False, index=True)
    variant_id = Column(Integer, ForeignKey("product_variants.id", ondelete="CASCADE"), nullable=False, index=True)
    size = Column(String(40), nullable=False, default="")
    stock_qty = Column(Integer, default=0, nullable=False)  # Total physical units
    reserved_qty = Column(Integer, default=0, nullable=False)  # Held by pending online payment orders
    low_stock_threshold = Column(Integer, default=8, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    product = relationship("Product", back_populates="inventory_records")
    variant = relationship("ProductVariant", back_populates="inventory")

    @property
    def available_qty(self) -> int:
        return max(0, (self.stock_qty or 0) - (self.reserved_qty or 0))


class CustomerAddress(Base):
    __tablename__ = "customer_addresses"

    id = Column(Integer, primary_key=True, index=True)
    customer_id = Column(Integer, ForeignKey("customers.id", ondelete="CASCADE"), nullable=False, index=True)
    label = Column(String(40), default="Home", nullable=False)
    full_name = Column(String(120), nullable=False)
    mobile = Column(String(15), nullable=False)
    email = Column(String(160), nullable=False)
    apartment = Column(String(200), nullable=False)  # House / Apartment
    street = Column(String(255), nullable=False)     # Street address
    landmark = Column(String(200), nullable=True)
    city = Column(String(100), nullable=False)
    state = Column(String(100), nullable=False)
    pincode = Column(String(6), nullable=False, index=True)
    is_default = Column(Boolean, default=False, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    customer = relationship("Customer", back_populates="addresses")


class Coupon(Base):
    __tablename__ = "coupons"

    id = Column(Integer, primary_key=True, index=True)
    code = Column(String(40), unique=True, index=True, nullable=False)
    description = Column(String(255), nullable=True)
    discount_type = Column(String(20), nullable=False)  # 'percent', 'flat', 'shipping'
    discount_value = Column(Integer, nullable=False, default=0)  # % (0-90) or flat INR
    max_discount = Column(Integer, nullable=True)  # cap for percent coupons
    min_order_value = Column(Integer, nullable=False, default=0)
    usage_limit = Column(Integer, nullable=True)
    usage_count = Column(Integer, nullable=False, default=0)
    valid_from = Column(DateTime(timezone=True), nullable=True)
    valid_until = Column(DateTime(timezone=True), nullable=True)
    is_active = Column(Boolean, default=True, nullable=False)
    first_order_only = Column(Boolean, default=False, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)


class Order(Base):
    __tablename__ = "orders"
    __table_args__ = (
        Index("ix_orders_status_payment", "order_status", "payment_status"),
    )

    id = Column(String(40), primary_key=True)  # e.g. KK-20261228-AB12CD
    customer_id = Column(Integer, ForeignKey("customers.id"), nullable=True, index=True)
    guest_email = Column(String(160), nullable=True, index=True)

    # Idempotency key sent from frontend to prevent duplicate submissions
    idempotency_key = Column(String(100), unique=True, nullable=True, index=True)

    # Snapshot of customer & delivery address at order time
    customer_name = Column(String(120), nullable=False)
    customer_mobile = Column(String(15), nullable=False)
    customer_email = Column(String(160), nullable=False, index=True)
    shipping_apartment = Column(String(200), nullable=False)
    shipping_street = Column(String(255), nullable=False)
    shipping_landmark = Column(String(200), nullable=True)
    shipping_city = Column(String(100), nullable=False)
    shipping_state = Column(String(100), nullable=False)
    shipping_pincode = Column(String(6), nullable=False, index=True)

    # Authoritative server-calculated amounts (INR whole rupees)
    mrp_subtotal = Column(Integer, nullable=False, default=0)
    subtotal = Column(Integer, nullable=False)  # sum(unit_price * qty)
    product_savings = Column(Integer, nullable=False, default=0)
    coupon_code = Column(String(40), nullable=True)
    coupon_discount = Column(Integer, nullable=False, default=0)
    delivery_charge = Column(Integer, nullable=False, default=0)
    total_amount = Column(Integer, nullable=False)  # final payable INR

    # Payment & lifecycle
    payment_method = Column(String(20), nullable=False)  # RAZORPAY or COD
    payment_status = Column(String(30), nullable=False, default="Pending")  # Pending, Paid, Failed, Cancelled, Refund Pending, Refunded
    order_status = Column(String(40), nullable=False, default="Pending Payment")
    cod_collected_at = Column(DateTime(timezone=True), nullable=True)
    cod_collected_by = Column(String(120), nullable=True)

    # Razorpay reference
    razorpay_order_id = Column(String(100), unique=True, nullable=True, index=True)

    # Inventory state flags (guarantees idempotent stock transitions)
    inventory_reserved = Column(Boolean, default=False, nullable=False)
    inventory_deducted = Column(Boolean, default=False, nullable=False)
    inventory_restored = Column(Boolean, default=False, nullable=False)

    # Cancellation / Return metadata
    cancel_reason = Column(Text, nullable=True)
    return_reason = Column(Text, nullable=True)
    notes = Column(Text, nullable=True)

    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False, index=True)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    customer = relationship("Customer", back_populates="orders")
    items = relationship("OrderItem", back_populates="order", cascade="all, delete-orphan")
    payments = relationship("Payment", back_populates="order", cascade="all, delete-orphan")
    status_history = relationship(
        "OrderStatusHistory",
        back_populates="order",
        cascade="all, delete-orphan",
        order_by="OrderStatusHistory.created_at.asc()",
    )
    refunds = relationship("RefundRecord", back_populates="order", cascade="all, delete-orphan")


class OrderItem(Base):
    __tablename__ = "order_items"

    id = Column(Integer, primary_key=True, index=True)
    order_id = Column(String(40), ForeignKey("orders.id", ondelete="CASCADE"), nullable=False, index=True)
    product_id = Column(String(60), ForeignKey("products.id"), nullable=False, index=True)
    variant_id = Column(Integer, ForeignKey("product_variants.id"), nullable=True)
    product_name = Column(String(200), nullable=False)
    product_image = Column(String(255), nullable=False)
    category_id = Column(String(60), nullable=False)
    size = Column(String(40), nullable=False, default="")
    quantity = Column(Integer, nullable=False)
    unit_mrp = Column(Integer, nullable=False)
    unit_price = Column(Integer, nullable=False)
    line_total = Column(Integer, nullable=False)
    reusable = Column(Boolean, default=True, nullable=False)

    order = relationship("Order", back_populates="items")


class Payment(Base):
    __tablename__ = "payments"

    id = Column(Integer, primary_key=True, index=True)
    order_id = Column(String(40), ForeignKey("orders.id", ondelete="CASCADE"), nullable=False, index=True)
    method = Column(String(20), nullable=False)  # RAZORPAY or COD
    status = Column(String(30), nullable=False, default="Pending")  # Pending, Paid, Failed, Cancelled, Refunded
    amount = Column(Integer, nullable=False)  # INR
    amount_paise = Column(Integer, nullable=False)
    currency = Column(String(10), default="INR", nullable=False)
    razorpay_order_id = Column(String(100), nullable=True, index=True)
    razorpay_payment_id = Column(String(100), unique=True, nullable=True, index=True)
    razorpay_signature = Column(String(256), nullable=True)
    verified = Column(Boolean, default=False, nullable=False)
    failure_code = Column(String(80), nullable=True)
    failure_description = Column(Text, nullable=True)
    collected_by = Column(String(120), nullable=True)
    paid_at = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    order = relationship("Order", back_populates="payments")


class PaymentEvent(Base):
    __tablename__ = "payment_events"

    id = Column(Integer, primary_key=True, index=True)
    event_id = Column(String(160), unique=True, nullable=False, index=True)  # idempotency key
    event_type = Column(String(80), nullable=False, index=True)
    source = Column(String(40), nullable=False, default="webhook")  # webhook, callback, admin, system
    order_id = Column(String(40), ForeignKey("orders.id", ondelete="SET NULL"), nullable=True, index=True)
    razorpay_order_id = Column(String(100), nullable=True, index=True)
    razorpay_payment_id = Column(String(100), nullable=True, index=True)
    signature_valid = Column(Boolean, default=False, nullable=False)
    payload_json = Column(JSON, nullable=True)
    processed = Column(Boolean, default=False, nullable=False)
    processing_note = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)


class OrderStatusHistory(Base):
    __tablename__ = "order_status_history"

    id = Column(Integer, primary_key=True, index=True)
    order_id = Column(String(40), ForeignKey("orders.id", ondelete="CASCADE"), nullable=False, index=True)
    from_status = Column(String(40), nullable=True)
    to_status = Column(String(40), nullable=False)
    note = Column(Text, nullable=True)
    changed_by = Column(String(120), nullable=False, default="system")
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    order = relationship("Order", back_populates="status_history")


class RefundRecord(Base):
    __tablename__ = "refund_records"

    id = Column(Integer, primary_key=True, index=True)
    order_id = Column(String(40), ForeignKey("orders.id", ondelete="CASCADE"), nullable=False, index=True)
    payment_id = Column(Integer, ForeignKey("payments.id", ondelete="SET NULL"), nullable=True)
    razorpay_refund_id = Column(String(100), unique=True, nullable=True)
    amount = Column(Integer, nullable=False)
    reason = Column(Text, nullable=True)
    status = Column(String(30), nullable=False, default="Pending")  # Pending, Processed, Failed, Rejected
    processed_by = Column(String(120), nullable=True)
    processed_at = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    order = relationship("Order", back_populates="refunds")


class StoreSetting(Base):
    __tablename__ = "store_settings"

    key = Column(String(80), primary_key=True)
    value = Column(Text, nullable=False, default="")
    description = Column(String(255), nullable=True)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)
