from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session, joinedload

from ..database import get_db
from ..models import Category, Coupon, Product, ProductInventory
from ..services.pricing import get_cod_policy, get_delivery_policy

router = APIRouter(prefix="/api/catalog", tags=["Catalog"])


def serialize_product(p: Product) -> dict:
    invs = p.inventory_records or []
    size_stock = {}
    total_stock = 0
    total_available = 0
    for inv in invs:
        key = inv.size or "DEFAULT"
        avail = inv.available_qty
        size_stock[key] = {
            "stock_qty": inv.stock_qty,
            "reserved_qty": inv.reserved_qty,
            "available_qty": avail,
            "low_stock_threshold": inv.low_stock_threshold,
        }
        total_stock += inv.stock_qty
        total_available += avail

    return {
        "id": p.id,
        "sku": p.sku,
        "name": p.name,
        "category": p.category_id,
        "category_id": p.category_id,
        "description": p.description or "",
        "details": p.details_json or [],
        "brand": p.brand,
        "price": p.price,
        "original": p.original_price,
        "stages": p.stages_json or [],
        "sizes": p.sizes_json or [],
        "imageKey": p.image_key,
        "reusable": p.reusable,
        "rating": p.rating,
        "reviews": p.reviews_count,
        "available": bool(p.is_available and p.status == "Active" and total_available > 0),
        "status": p.status,
        "total_stock": total_stock,
        "available_stock": total_available,
        "size_stock": size_stock,
        "created": p.created_rank,
    }


@router.get("/categories")
def list_categories(db: Session = Depends(get_db)):
    rows = db.query(Category).filter(Category.is_active.is_(True)).order_by(Category.sort_order.asc()).all()
    return [
        {
            "id": c.id,
            "name": c.name,
            "description": c.description or "",
            "image_key": c.image_key,
            "products_count": db.query(Product).filter(Product.category_id == c.id).count(),
        }
        for c in rows
    ]


@router.get("/products")
def list_products(
    category: Optional[str] = Query(default=None),
    stage: Optional[str] = Query(default=None),
    q: Optional[str] = Query(default=None),
    in_stock: bool = Query(default=False),
    db: Session = Depends(get_db),
):
    query = db.query(Product).options(joinedload(Product.inventory_records))
    if category:
        query = query.filter(Product.category_id == category)
    rows = query.order_by(Product.created_rank.desc()).all()

    results = []
    q_norm = (q or "").strip().lower()
    for p in rows:
        if stage and stage not in (p.stages_json or []):
            continue
        if q_norm:
            haystack = f"{p.name} {p.category_id} {p.description or ''} {p.brand}".lower()
            if not all(term in haystack for term in q_norm.split()):
                continue
        item = serialize_product(p)
        if in_stock and not item["available"]:
            continue
        results.append(item)
    return results


@router.get("/products/{product_id}")
def get_product(product_id: str, db: Session = Depends(get_db)):
    product = (
        db.query(Product)
        .options(joinedload(Product.inventory_records))
        .filter(Product.id == product_id)
        .first()
    )
    if not product:
        raise HTTPException(status_code=404, detail="Product not found.")
    return serialize_product(product)


@router.get("/coupons")
def list_active_coupons(db: Session = Depends(get_db)):
    rows = db.query(Coupon).filter(Coupon.is_active.is_(True)).order_by(Coupon.min_order_value.asc()).all()
    return [
        {
            "code": c.code,
            "description": c.description or "",
            "discount_type": c.discount_type,
            "discount_value": c.discount_value,
            "max_discount": c.max_discount,
            "min_order_value": c.min_order_value,
            "first_order_only": c.first_order_only,
        }
        for c in rows
    ]


@router.get("/store-config")
def get_public_store_config(db: Session = Depends(get_db)):
    """Public checkout configuration (NO secrets exposed!)."""
    from ..config import settings
    return {
        "cod": get_cod_policy(db),
        "delivery": get_delivery_policy(db),
        "razorpay_enabled": settings.razorpay_configured,
        "razorpay_mode": "test" if settings.RAZORPAY_KEY_ID.startswith("rzp_test_") else (
            "live" if settings.RAZORPAY_KEY_ID.startswith("rzp_live_") else "unconfigured"
        ),
    }
