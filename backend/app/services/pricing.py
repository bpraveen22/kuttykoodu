from datetime import datetime, timezone
from typing import Optional
from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from ..config import settings
from ..models import Coupon, Product, ProductInventory, ProductVariant, StoreSetting, Order


def get_store_setting(db: Session, key: str, default: str) -> str:
    row = db.query(StoreSetting).filter(StoreSetting.key == key).first()
    return row.value if row is not None else default


def get_cod_policy(db: Session) -> dict:
    enabled_raw = get_store_setting(db, "cod_enabled", "true" if settings.COD_ENABLED else "false")
    enabled = enabled_raw.strip().lower() in {"1", "true", "yes", "on"}
    max_val_raw = get_store_setting(db, "cod_max_order_value", str(settings.COD_MAX_ORDER_VALUE))
    try:
        max_order_value = int(max_val_raw)
    except ValueError:
        max_order_value = settings.COD_MAX_ORDER_VALUE
    allowed_pins_raw = get_store_setting(db, "cod_allowed_pincodes", settings.COD_ALLOWED_PINCODES)
    allowed_pincodes = [p.strip() for p in allowed_pins_raw.split(",") if p.strip()]
    return {
        "enabled": enabled,
        "max_order_value": max_order_value,
        "allowed_pincodes": allowed_pincodes,
    }


def get_delivery_policy(db: Session) -> dict:
    threshold_raw = get_store_setting(db, "free_delivery_threshold", str(settings.FREE_DELIVERY_THRESHOLD))
    charge_raw = get_store_setting(db, "delivery_charge", str(settings.DELIVERY_CHARGE))
    try:
        free_threshold = int(threshold_raw)
    except ValueError:
        free_threshold = settings.FREE_DELIVERY_THRESHOLD
    try:
        charge = int(charge_raw)
    except ValueError:
        charge = settings.DELIVERY_CHARGE
    return {"free_delivery_threshold": free_threshold, "delivery_charge": charge}


def check_cod_eligibility(db: Session, total_amount: int, pincode: Optional[str] = None) -> dict:
    policy = get_cod_policy(db)
    if not policy["enabled"]:
        return {
            "eligible": False,
            "reason": "Cash on Delivery is currently disabled.",
            **policy,
        }
    if total_amount > policy["max_order_value"]:
        return {
            "eligible": False,
            "reason": f"Cash on Delivery is available only for orders up to ₹{policy['max_order_value']:,}.",
            **policy,
        }
    if pincode and policy["allowed_pincodes"] and pincode not in policy["allowed_pincodes"]:
        return {
            "eligible": False,
            "reason": f"Cash on Delivery is not available for PIN code {pincode}.",
            **policy,
        }
    return {"eligible": True, "reason": None, **policy}


def validate_coupon(
    db: Session,
    code: Optional[str],
    subtotal: int,
    customer_id: Optional[int] = None,
) -> tuple[Optional[Coupon], int, bool, Optional[str]]:
    """Returns (coupon_obj, discount_amount, free_shipping_override, message)."""
    if not code or not code.strip():
        return None, 0, False, None

    norm = code.strip().upper()
    coupon = db.query(Coupon).filter(Coupon.code == norm).first()
    if not coupon or not coupon.is_active:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Coupon code '{norm}' is invalid or inactive.",
        )

    now = datetime.now(timezone.utc)
    if coupon.valid_from:
        vf = coupon.valid_from if coupon.valid_from.tzinfo else coupon.valid_from.replace(tzinfo=timezone.utc)
        if now < vf:
            raise HTTPException(status_code=400, detail=f"Coupon '{norm}' is not active yet.")
    if coupon.valid_until:
        vu = coupon.valid_until if coupon.valid_until.tzinfo else coupon.valid_until.replace(tzinfo=timezone.utc)
        if now > vu:
            raise HTTPException(status_code=400, detail=f"Coupon '{norm}' has expired.")
    if coupon.usage_limit is not None and coupon.usage_count >= coupon.usage_limit:
        raise HTTPException(status_code=400, detail=f"Coupon '{norm}' usage limit has been reached.")
    if subtotal < coupon.min_order_value:
        raise HTTPException(
            status_code=400,
            detail=f"Add ₹{coupon.min_order_value - subtotal:,} more to use coupon '{norm}' (min order ₹{coupon.min_order_value:,}).",
        )
    if coupon.first_order_only and customer_id is not None:
        existing_orders = (
            db.query(Order)
            .filter(Order.customer_id == customer_id, Order.order_status != "Cancelled")
            .count()
        )
        if existing_orders > 0:
            raise HTTPException(
                status_code=400,
                detail=f"Coupon '{norm}' is valid only on your first order.",
            )

    discount = 0
    free_shipping = False
    if coupon.discount_type == "percent":
        discount = round((subtotal * coupon.discount_value) / 100)
        if coupon.max_discount is not None:
            discount = min(discount, coupon.max_discount)
        discount = min(discount, max(0, subtotal - 1))
        msg = f"{coupon.discount_value}% off applied!"
    elif coupon.discount_type == "flat":
        discount = min(coupon.discount_value, max(0, subtotal - 1))
        msg = f"₹{discount:,} discount applied!"
    elif coupon.discount_type == "shipping":
        free_shipping = True
        msg = "Free delivery applied!"
    else:
        msg = "Coupon applied!"

    return coupon, int(discount), free_shipping, msg


def calculate_quote(
    db: Session,
    items_input: list[dict],
    coupon_code: Optional[str] = None,
    pincode: Optional[str] = None,
    customer_id: Optional[int] = None,
    strict_coupon: bool = True,
) -> dict:
    """
    Authoritative server-side cart calculation.
    Ignores ANY frontend-supplied price, discount, or total.
    """
    if not items_input:
        raise HTTPException(status_code=400, detail="Your shopping bag is empty.")

    # Merge duplicate (product_id, size) rows safely
    merged: dict[tuple[str, str], int] = {}
    for row in items_input:
        pid = str(row["product_id"])
        size = (row.get("size") or "").strip()
        qty = int(row["qty"])
        if qty < 1 or qty > 99:
            raise HTTPException(status_code=400, detail="Quantity must be between 1 and 99.")
        merged[(pid, size)] = merged.get((pid, size), 0) + qty

    lines = []
    mrp_subtotal = 0
    subtotal = 0
    stock_errors = []

    for (pid, size), qty in merged.items():
        if qty > 99:
            raise HTTPException(status_code=400, detail="Maximum 99 units allowed per item.")
        product = db.query(Product).filter(Product.id == pid).first()
        if not product:
            raise HTTPException(status_code=404, detail=f"Product '{pid}' not found.")
        if not product.is_available or product.status != "Active":
            stock_errors.append(f"{product.name} is currently unavailable.")
            continue

        sizes = product.sizes_json or []
        if sizes and size not in sizes:
            raise HTTPException(
                status_code=400,
                detail=f"Please select a valid size for {product.name} ({', '.join(sizes)}).",
            )
        if not sizes:
            size = ""

        variant = (
            db.query(ProductVariant)
            .filter(ProductVariant.product_id == pid, ProductVariant.size == size, ProductVariant.is_active.is_(True))
            .first()
        )
        inv = None
        if variant:
            inv = db.query(ProductInventory).filter(ProductInventory.variant_id == variant.id).first()

        available_qty = inv.available_qty if inv else 0
        if available_qty < qty:
            if available_qty <= 0:
                stock_errors.append(f"{product.name}{f' ({size})' if size else ''} is out of stock.")
            else:
                stock_errors.append(
                    f"Only {available_qty} left for {product.name}{f' ({size})' if size else ''}."
                )

        unit_price = variant.price_override if (variant and variant.price_override is not None) else product.price
        unit_mrp = max(product.original_price or unit_price, unit_price)
        line_total = unit_price * qty
        mrp_subtotal += unit_mrp * qty
        subtotal += line_total

        lines.append({
            "product_id": product.id,
            "variant_id": variant.id if variant else None,
            "product_name": product.name,
            "product_image": product.image_key,
            "category_id": product.category_id,
            "size": size,
            "quantity": qty,
            "unit_mrp": unit_mrp,
            "unit_price": unit_price,
            "line_total": line_total,
            "available_qty": available_qty,
            "reusable": bool(product.reusable),
        })

    if stock_errors:
        raise HTTPException(status_code=400, detail=" ".join(stock_errors))

    product_savings = max(0, mrp_subtotal - subtotal)

    coupon_obj = None
    coupon_discount = 0
    free_shipping_coupon = False
    coupon_message = None
    coupon_error = None
    applied_code = None

    if coupon_code and coupon_code.strip():
        try:
            coupon_obj, coupon_discount, free_shipping_coupon, coupon_message = validate_coupon(
                db, coupon_code, subtotal, customer_id
            )
            applied_code = coupon_obj.code if coupon_obj else None
        except HTTPException as exc:
            if strict_coupon:
                raise
            coupon_error = exc.detail

    delivery_policy = get_delivery_policy(db)
    after_coupon = max(0, subtotal - coupon_discount)
    if after_coupon == 0 or after_coupon >= delivery_policy["free_delivery_threshold"] or free_shipping_coupon:
        delivery_charge = 0
    else:
        delivery_charge = delivery_policy["delivery_charge"]

    total_amount = after_coupon + delivery_charge
    cod_info = check_cod_eligibility(db, total_amount, pincode)

    return {
        "lines": lines,
        "mrp_subtotal": mrp_subtotal,
        "subtotal": subtotal,
        "product_savings": product_savings,
        "coupon_code": applied_code,
        "coupon_discount": coupon_discount,
        "coupon_message": coupon_message,
        "coupon_error": coupon_error,
        "coupon_obj": coupon_obj,
        "delivery_charge": delivery_charge,
        "free_delivery_threshold": delivery_policy["free_delivery_threshold"],
        "total_amount": total_amount,
        "cod": cod_info,
    }
