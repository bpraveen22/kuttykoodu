import json
from datetime import datetime, timedelta, timezone
from pathlib import Path
from sqlalchemy.orm import Session

from ..config import settings
from ..models import (
    AdminUser,
    Category,
    Coupon,
    Product,
    ProductInventory,
    ProductVariant,
    StoreSetting,
)
from ..security import hash_password

SEED_PATH = Path(__file__).resolve().parent.parent.parent / "seed_data.json"


# Realistic baseline stock (some intentionally low for Low Stock alerts!)
def _initial_stock(product_id: str, size_idx: int = 0) -> int:
    pid_num = int(product_id) if product_id.isdigit() else 50
    low_stock_map = {1: 5, 14: 6, 20: 7, 21: 4, 24: 5, 53: 3}
    if pid_num in low_stock_map:
        return max(2, low_stock_map[pid_num] - (size_idx % 2))
    if pid_num % 11 == 0:
        return 6
    return 18 + ((pid_num * 7 + size_idx * 3) % 28)


def seed_database(db: Session):
    """Idempotent seeding: preserves existing rows, never duplicates products."""
    # 1. Default Admin User
    admin = db.query(AdminUser).filter(AdminUser.email == settings.DEFAULT_ADMIN_EMAIL).first()
    if not admin:
        db.add(
            AdminUser(
                name=settings.DEFAULT_ADMIN_NAME,
                email=settings.DEFAULT_ADMIN_EMAIL,
                password_hash=hash_password(settings.DEFAULT_ADMIN_PASSWORD),
                role="Super Admin",
                is_active=True,
            )
        )

    # 2. Store Settings (configurable COD & delivery)
    default_settings = {
        "store_name": ("KuttyKoodu", "Store Brand Name"),
        "tagline": ("From Bump to Little Steps", "Store Tagline"),
        "support_email": ("care@kuttykoodu.com", "Customer care email"),
        "support_phone": ("+91 98765 43210", "Support phone number"),
        "address": ("12, Nest Avenue, Anna Nagar, Chennai, Tamil Nadu 600040", "Dispatch address"),
        "free_delivery_threshold": (str(settings.FREE_DELIVERY_THRESHOLD), "Free delivery above INR"),
        "delivery_charge": (str(settings.DELIVERY_CHARGE), "Standard delivery charge INR"),
        "cod_enabled": ("true" if settings.COD_ENABLED else "false", "Enable Cash on Delivery"),
        "cod_max_order_value": (str(settings.COD_MAX_ORDER_VALUE), "Maximum COD order value INR"),
        "cod_allowed_pincodes": (settings.COD_ALLOWED_PINCODES, "Comma-separated allowed COD PIN codes (empty=all)"),
    }
    for key, (val, desc) in default_settings.items():
        if not db.query(StoreSetting).filter(StoreSetting.key == key).first():
            db.add(StoreSetting(key=key, value=val, description=desc))

    # 3. Coupons (matching existing AdminOffers codes!)
    default_coupons = [
        ("NESTLOVE", "15% off on orders above ₹999", "percent", 15, 500, 999, False),
        ("BUMP20", "Flat ₹200 off on orders above ₹1,499", "flat", 200, None, 1499, False),
        ("WELCOME10", "10% off on your first KuttyKoodu order", "percent", 10, 300, 499, True),
        ("FREESHIP", "Free delivery on orders above ₹499", "shipping", 0, None, 499, False),
    ]
    expiry = datetime.now(timezone.utc) + timedelta(days=365)
    for code, desc, dtype, dval, max_d, min_ord, first_only in default_coupons:
        if not db.query(Coupon).filter(Coupon.code == code).first():
            db.add(
                Coupon(
                    code=code,
                    description=desc,
                    discount_type=dtype,
                    discount_value=dval,
                    max_discount=max_d,
                    min_order_value=min_ord,
                    first_order_only=first_only,
                    valid_until=expiry,
                    is_active=True,
                )
            )

    # 4. Catalog Categories, Products, Variants & Inventory from seed_data.json
    if SEED_PATH.exists():
        data = json.loads(SEED_PATH.read_text(encoding="utf-8"))
        for idx, (cat_id, cat_name) in enumerate(data.get("categories", [])):
            if not db.query(Category).filter(Category.id == cat_id).first():
                db.add(
                    Category(
                        id=cat_id,
                        name=cat_name,
                        sort_order=idx,
                        is_active=True,
                    )
                )
        db.flush()

        for p in data.get("products", []):
            pid = str(p["id"])
            existing_product = db.query(Product).filter(Product.id == pid).first()
            if not existing_product:
                sku = f"KK{int(pid):04d}" if pid.isdigit() else f"KK-{pid.upper()}"
                existing_product = Product(
                    id=pid,
                    sku=sku,
                    name=p["name"],
                    category_id=p["category"],
                    description=p.get("description") or "",
                    details_json=p.get("details") or [],
                    brand=p.get("brand") or "KuttyKoodu",
                    price=int(p["price"]),
                    original_price=int(p.get("original") or p["price"]),
                    stages_json=p.get("stages") or [],
                    sizes_json=p.get("sizes") or [],
                    image_key=p.get("imageKey") or f"/images/catalog/item-{pid}.jpg",
                    reusable=bool(p.get("reusable", True)),
                    rating=float(p.get("rating") or 4.8),
                    reviews_count=int(p.get("reviews") or 0),
                    is_available=bool(p.get("available", True)),
                    status="Active",
                    created_rank=int(p.get("created") or 0),
                )
                db.add(existing_product)
                db.flush()

            # Ensure variants & inventory records exist (idempotent)
            sizes = p.get("sizes") or [""]
            if not sizes:
                sizes = [""]
            for s_idx, size in enumerate(sizes):
                variant = (
                    db.query(ProductVariant)
                    .filter(ProductVariant.product_id == pid, ProductVariant.size == size)
                    .first()
                )
                if not variant:
                    v_sku = f"{existing_product.sku}-{size}" if size else existing_product.sku
                    # Guard uniqueness if SKU somehow collides
                    if db.query(ProductVariant).filter(ProductVariant.sku == v_sku).first():
                        v_sku = f"{v_sku}-{pid}-{s_idx}"
                    variant = ProductVariant(
                        product_id=pid,
                        size=size,
                        sku=v_sku,
                        is_active=True,
                    )
                    db.add(variant)
                    db.flush()

                inv = db.query(ProductInventory).filter(ProductInventory.variant_id == variant.id).first()
                if not inv:
                    db.add(
                        ProductInventory(
                            product_id=pid,
                            variant_id=variant.id,
                            size=size,
                            stock_qty=_initial_stock(pid, s_idx),
                            reserved_qty=0,
                            low_stock_threshold=8,
                        )
                    )

    db.commit()
