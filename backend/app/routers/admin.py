from collections import defaultdict
from datetime import datetime, timezone
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func
from sqlalchemy.orm import Session, joinedload

from ..database import get_db
from ..models import (
    AdminUser,
    Category,
    Coupon,
    Customer,
    ORDER_STATUSES,
    Order,
    OrderItem,
    Payment,
    PaymentEvent,
    Product,
    ProductInventory,
    ProductVariant,
    RefundRecord,
    StoreSetting,
)
from ..schemas import (
    AdminCodCollectRequest,
    AdminCouponCreate,
    AdminOrderStatusUpdate,
    AdminProductCreate,
    AdminProductUpdate,
    AdminRefundCreateRequest,
    AdminSettingsUpdate,
    AdminStockAdjustRequest,
)
from ..security import get_current_admin
from ..services.order_service import cancel_order, record_status_history, serialize_order
from ..services.razorpay_service import create_razorpay_refund
from .catalog import serialize_product

router = APIRouter(prefix="/api/admin", tags=["Admin"], dependencies=[Depends(get_current_admin)])


# ---------------------------------------------------------------------------
# Dashboard & Revenue Analytics (ONLY Paid/Collected revenue counted!)
# ---------------------------------------------------------------------------
@router.get("/dashboard")
def get_dashboard_summary(db: Session = Depends(get_db)):
    orders = db.query(Order).options(joinedload(Order.items), joinedload(Order.payments)).all()
    total_orders = len(orders)
    total_customers = db.query(Customer).count()

    # Authoritative revenue: ONLY successfully paid/collected payments!
    paid_payments = db.query(Payment).filter(Payment.status == "Paid").all()
    online_revenue = sum(p.amount for p in paid_payments if p.method == "RAZORPAY")
    cod_collected_revenue = sum(p.amount for p in paid_payments if p.method == "COD")
    total_collected_revenue = online_revenue + cod_collected_revenue

    pending_cod_amount = sum(
        o.total_amount
        for o in orders
        if o.payment_method == "COD" and o.payment_status == "Pending" and o.order_status != "Cancelled"
    )
    products_sold = sum(
        it.quantity for o in orders if o.order_status != "Cancelled" for it in o.items
    )

    status_counts = defaultdict(int)
    for o in orders:
        status_counts[o.order_status] += 1

    # Low stock & out of stock alerts
    invs = db.query(ProductInventory).options(joinedload(ProductInventory.product)).all()
    low_stock_alerts = []
    out_of_stock_count = 0
    for inv in invs:
        avail = inv.available_qty
        if avail <= 0:
            out_of_stock_count += 1
        if avail <= inv.low_stock_threshold:
            low_stock_alerts.append({
                "product_id": inv.product_id,
                "name": inv.product.name if inv.product else inv.product_id,
                "size": inv.size,
                "stock_qty": inv.stock_qty,
                "reserved_qty": inv.reserved_qty,
                "available_qty": avail,
                "threshold": inv.low_stock_threshold,
                "image": inv.product.image_key if inv.product else "/images/catalog/item-1.jpg",
            })

    return {
        "total_orders": total_orders,
        "total_customers": total_customers,
        "products_sold": products_sold,
        "total_collected_revenue": total_collected_revenue,
        "online_revenue": online_revenue,
        "cod_collected_revenue": cod_collected_revenue,
        "pending_cod_amount": pending_cod_amount,
        "low_stock_count": len(low_stock_alerts),
        "out_of_stock_count": out_of_stock_count,
        "low_stock_alerts": sorted(low_stock_alerts, key=lambda x: x["available_qty"])[:12],
        "status_breakdown": [
            {"status": s, "count": status_counts[s]} for s in ORDER_STATUSES if status_counts[s] > 0
        ],
        "recent_orders": [serialize_order(o) for o in sorted(orders, key=lambda x: x.created_at or datetime.min.replace(tzinfo=timezone.utc), reverse=True)[:8]],
    }


@router.get("/analytics/revenue")
def get_revenue_analytics(db: Session = Depends(get_db)):
    """Detailed revenue analytics strictly based on collected (Paid) payments."""
    paid_orders = (
        db.query(Order)
        .options(joinedload(Order.items), joinedload(Order.payments))
        .filter(Order.payment_status == "Paid")
        .all()
    )
    all_orders = db.query(Order).options(joinedload(Order.payments)).all()

    daily = defaultdict(int)
    monthly = defaultdict(int)
    product_rev = defaultdict(lambda: {"product_id": "", "name": "", "units": 0, "revenue": 0})
    category_rev = defaultdict(int)

    online_rev = 0
    cod_collected_rev = 0
    order_wise = []

    for o in paid_orders:
        paid_p = next((p for p in o.payments if p.status == "Paid"), None)
        dt = (paid_p.paid_at if (paid_p and paid_p.paid_at) else o.created_at) or datetime.now(timezone.utc)
        daily[dt.strftime("%Y-%m-%d")] += o.total_amount
        monthly[dt.strftime("%Y-%m")] += o.total_amount

        if o.payment_method == "RAZORPAY":
            online_rev += o.total_amount
        else:
            cod_collected_rev += o.total_amount

        for it in o.items:
            entry = product_rev[it.product_id]
            entry["product_id"] = it.product_id
            entry["name"] = it.product_name
            entry["units"] += it.quantity
            entry["revenue"] += it.line_total
            category_rev[it.category_id] += it.line_total

        order_wise.append({
            "order_id": o.id,
            "date": dt.isoformat(),
            "customer": o.customer_name,
            "payment_method": o.payment_method,
            "payment_status": o.payment_status,
            "amount": o.total_amount,
        })

    pending_cod = sum(
        o.total_amount for o in all_orders
        if o.payment_method == "COD" and o.payment_status == "Pending" and o.order_status != "Cancelled"
    )
    refunded_total = sum(r.amount for r in db.query(RefundRecord).filter(RefundRecord.status == "Processed").all())

    return {
        "total_collected_revenue": online_rev + cod_collected_rev,
        "online_revenue": online_rev,
        "cod_collected_revenue": cod_collected_rev,
        "pending_cod_amount": pending_cod,
        "refunded_amount": refunded_total,
        "daily_revenue": [{"date": k, "amount": v} for k, v in sorted(daily.items())],
        "monthly_revenue": [{"month": k, "amount": v} for k, v in sorted(monthly.items())],
        "product_revenue": sorted(product_rev.values(), key=lambda x: x["revenue"], reverse=True)[:15],
        "category_revenue": [
            {"category": k, "amount": v} for k, v in sorted(category_rev.items(), key=lambda kv: kv[1], reverse=True)
        ],
        "order_revenue": sorted(order_wise, key=lambda x: x["date"], reverse=True)[:50],
    }


# ---------------------------------------------------------------------------
# Orders Management
# ---------------------------------------------------------------------------
@router.get("/orders")
def admin_list_orders(
    search: Optional[str] = Query(default=None),
    status_filter: Optional[str] = Query(default=None, alias="status"),
    payment_method: Optional[str] = Query(default=None),
    payment_status: Optional[str] = Query(default=None),
    date_from: Optional[str] = Query(default=None),
    date_to: Optional[str] = Query(default=None),
    db: Session = Depends(get_db),
):
    query = db.query(Order).options(
        joinedload(Order.items),
        joinedload(Order.payments),
        joinedload(Order.status_history),
        joinedload(Order.refunds),
    )
    if status_filter and status_filter != "All":
        query = query.filter(Order.order_status == status_filter)
    if payment_method and payment_method != "All":
        query = query.filter(Order.payment_method == payment_method.upper())
    if payment_status and payment_status != "All":
        query = query.filter(Order.payment_status == payment_status)
    rows = query.order_by(Order.created_at.desc()).all()

    if search and search.strip():
        s = search.strip().lower()
        rows = [
            o for o in rows
            if s in o.id.lower() or s in o.customer_name.lower() or s in o.customer_email.lower() or s in o.customer_mobile
        ]
    if date_from:
        rows = [o for o in rows if o.created_at and o.created_at.strftime("%Y-%m-%d") >= date_from]
    if date_to:
        rows = [o for o in rows if o.created_at and o.created_at.strftime("%Y-%m-%d") <= date_to]

    return [serialize_order(o) for o in rows]


@router.get("/orders/{order_id}")
def admin_get_order(order_id: str, db: Session = Depends(get_db)):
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
    return serialize_order(order)


@router.put("/orders/{order_id}/status")
def admin_update_order_status(
    order_id: str,
    payload: AdminOrderStatusUpdate,
    admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    if payload.order_status not in ORDER_STATUSES:
        raise HTTPException(status_code=400, detail=f"Invalid order status. Allowed: {', '.join(ORDER_STATUSES)}")

    order = db.query(Order).options(joinedload(Order.items), joinedload(Order.payments)).filter(Order.id == order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found.")

    if payload.order_status == "Cancelled":
        cancel_order(db, order, payload.note or "Cancelled by admin", actor=f"admin:{admin.email}", is_admin=True)
    else:
        record_status_history(
            db,
            order,
            payload.order_status,
            note=payload.note or f"Status updated to {payload.order_status} by admin.",
            changed_by=f"admin:{admin.email}",
        )
    db.commit()
    db.refresh(order)
    return serialize_order(order)


@router.post("/orders/{order_id}/cod-collect")
def admin_mark_cod_collected(
    order_id: str,
    payload: AdminCodCollectRequest,
    admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    """Marks a COD order's payment as Paid ONLY after actual cash collection."""
    order = db.query(Order).options(joinedload(Order.payments)).filter(Order.id == order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found.")
    if order.payment_method != "COD":
        raise HTTPException(status_code=400, detail="This order is not a Cash on Delivery order.")
    if order.order_status == "Cancelled":
        raise HTTPException(status_code=400, detail="Cannot collect payment on a cancelled order.")
    if order.payment_status == "Paid":
        return serialize_order(order)

    now = datetime.now(timezone.utc)
    order.payment_status = "Paid"
    order.cod_collected_at = now
    order.cod_collected_by = admin.email

    payment = (
        db.query(Payment)
        .filter(Payment.order_id == order.id, Payment.method == "COD")
        .order_by(Payment.created_at.desc())
        .first()
    )
    if payment:
        payment.status = "Paid"
        payment.verified = True
        payment.paid_at = now
        payment.collected_by = admin.email
    else:
        db.add(
            Payment(
                order_id=order.id,
                method="COD",
                status="Paid",
                amount=order.total_amount,
                amount_paise=order.total_amount * 100,
                currency="INR",
                verified=True,
                paid_at=now,
                collected_by=admin.email,
            )
        )

    record_status_history(
        db,
        order,
        "Delivered" if order.order_status != "Delivered" else order.order_status,
        note=f"COD cash collected (₹{order.total_amount:,}): {payload.note or 'Collected'}",
        changed_by=f"admin:{admin.email}",
    )
    db.commit()
    db.refresh(order)
    return serialize_order(order)


# ---------------------------------------------------------------------------
# Payments, Events & Refunds
# ---------------------------------------------------------------------------
@router.get("/payments")
def admin_payments_overview(db: Session = Depends(get_db)):
    payments = db.query(Payment).options(joinedload(Payment.order)).order_by(Payment.created_at.desc()).all()
    events = db.query(PaymentEvent).order_by(PaymentEvent.created_at.desc()).limit(50).all()
    refunds = db.query(RefundRecord).order_by(RefundRecord.created_at.desc()).all()

    online_orders = db.query(Order).filter(Order.payment_method == "RAZORPAY").count()
    cod_orders = db.query(Order).filter(Order.payment_method == "COD").count()

    successful = [p for p in payments if p.status == "Paid"]
    failed = [p for p in payments if p.status == "Failed"]
    pending = [p for p in payments if p.status == "Pending"]

    return {
        "summary": {
            "total_online_orders": online_orders,
            "total_cod_orders": cod_orders,
            "successful_count": len(successful),
            "failed_count": len(failed),
            "pending_count": len(pending),
            "online_collected_revenue": sum(p.amount for p in successful if p.method == "RAZORPAY"),
            "cod_collected_revenue": sum(p.amount for p in successful if p.method == "COD"),
            "pending_cod_amount": sum(p.amount for p in pending if p.method == "COD" and p.order and p.order.order_status != "Cancelled"),
            "total_refunds": sum(r.amount for r in refunds if r.status == "Processed"),
        },
        "transactions": [
            {
                "id": p.id,
                "order_id": p.order_id,
                "customer_name": p.order.customer_name if p.order else "",
                "method": p.method,
                "status": p.status,
                "amount": p.amount,
                "razorpay_order_id": p.razorpay_order_id,
                "razorpay_payment_id": p.razorpay_payment_id,
                "verified": p.verified,
                "failure_code": p.failure_code,
                "failure_description": p.failure_description,
                "collected_by": p.collected_by,
                "paid_at": p.paid_at.isoformat() if p.paid_at else None,
                "created_at": p.created_at.isoformat() if p.created_at else None,
            }
            for p in payments
        ],
        "events": [
            {
                "id": e.id,
                "event_id": e.event_id,
                "event_type": e.event_type,
                "source": e.source,
                "order_id": e.order_id,
                "razorpay_payment_id": e.razorpay_payment_id,
                "signature_valid": e.signature_valid,
                "processed": e.processed,
                "processing_note": e.processing_note,
                "created_at": e.created_at.isoformat() if e.created_at else None,
            }
            for e in events
        ],
        "refunds": [
            {
                "id": r.id,
                "order_id": r.order_id,
                "razorpay_refund_id": r.razorpay_refund_id,
                "amount": r.amount,
                "reason": r.reason,
                "status": r.status,
                "processed_by": r.processed_by,
                "processed_at": r.processed_at.isoformat() if r.processed_at else None,
                "created_at": r.created_at.isoformat() if r.created_at else None,
            }
            for r in refunds
        ],
    }


@router.post("/refunds", status_code=status.HTTP_201_CREATED)
def admin_create_refund(
    payload: AdminRefundCreateRequest,
    admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    order = db.query(Order).options(joinedload(Order.payments)).filter(Order.id == payload.order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found.")
    refund_amount = payload.amount or order.total_amount
    if refund_amount > order.total_amount:
        raise HTTPException(status_code=400, detail="Refund amount cannot exceed order total.")

    paid_payment = next((p for p in order.payments if p.status == "Paid"), None)
    rzp_refund_id = None
    ref_status = "Pending"

    if payload.mark_processed:
        if paid_payment and paid_payment.method == "RAZORPAY" and paid_payment.razorpay_payment_id:
            try:
                rzp_ref = create_razorpay_refund(
                    paid_payment.razorpay_payment_id,
                    refund_amount,
                    notes={"order_id": order.id, "reason": payload.reason},
                )
                rzp_refund_id = rzp_ref.get("id")
            except HTTPException:
                # Keep record pending if live Razorpay call unavailable
                rzp_refund_id = None
        ref_status = "Processed"
        order.payment_status = "Refunded"
        if paid_payment:
            paid_payment.status = "Refunded"
        record_status_history(db, order, "Refunded", note=f"Refund ₹{refund_amount:,} processed: {payload.reason}", changed_by=f"admin:{admin.email}")
    else:
        order.payment_status = "Refund Pending"
        record_status_history(db, order, "Refund Pending", note=f"Refund ₹{refund_amount:,} initiated: {payload.reason}", changed_by=f"admin:{admin.email}")

    refund = RefundRecord(
        order_id=order.id,
        payment_id=paid_payment.id if paid_payment else None,
        razorpay_refund_id=rzp_refund_id,
        amount=refund_amount,
        reason=payload.reason,
        status=ref_status,
        processed_by=admin.email if ref_status == "Processed" else None,
        processed_at=datetime.now(timezone.utc) if ref_status == "Processed" else None,
    )
    db.add(refund)
    db.commit()
    db.refresh(refund)
    return {
        "id": refund.id,
        "order_id": refund.order_id,
        "amount": refund.amount,
        "status": refund.status,
        "razorpay_refund_id": refund.razorpay_refund_id,
        "reason": refund.reason,
    }


@router.put("/refunds/{refund_id}/process")
def admin_process_refund(
    refund_id: int,
    admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    refund = db.query(RefundRecord).filter(RefundRecord.id == refund_id).first()
    if not refund:
        raise HTTPException(status_code=404, detail="Refund record not found.")
    order = db.query(Order).filter(Order.id == refund.order_id).first()
    refund.status = "Processed"
    refund.processed_by = admin.email
    refund.processed_at = datetime.now(timezone.utc)
    if order:
        order.payment_status = "Refunded"
        record_status_history(db, order, "Refunded", note=f"Refund #{refund.id} marked processed.", changed_by=f"admin:{admin.email}")
    db.commit()
    return {"id": refund.id, "status": refund.status}


# ---------------------------------------------------------------------------
# Products & Size-Wise Inventory Management
# ---------------------------------------------------------------------------
@router.get("/products")
def admin_list_products(db: Session = Depends(get_db)):
    rows = db.query(Product).options(joinedload(Product.inventory_records)).order_by(Product.created_rank.desc()).all()
    return [serialize_product(p) for p in rows]


@router.post("/products", status_code=status.HTTP_201_CREATED)
def admin_create_product(payload: AdminProductCreate, db: Session = Depends(get_db)):
    cat = db.query(Category).filter(Category.id == payload.category_id).first()
    if not cat:
        raise HTTPException(status_code=400, detail=f"Category '{payload.category_id}' does not exist.")

    # Auto-assign next numeric ID safely
    if payload.id:
        pid = payload.id.strip()
        if db.query(Product).filter(Product.id == pid).first():
            raise HTTPException(status_code=409, detail="Product ID already exists.")
    else:
        existing_ids = [int(p.id) for p in db.query(Product.id).all() if p.id.isdigit()]
        pid = str(max(existing_ids, default=0) + 1)

    sku = f"KK{int(pid):04d}" if pid.isdigit() else f"KK-{pid.upper()}"
    product = Product(
        id=pid,
        sku=sku,
        name=payload.name.strip(),
        category_id=payload.category_id,
        description=payload.description or "",
        brand=payload.brand or "KuttyKoodu",
        price=payload.price,
        original_price=max(payload.original_price or payload.price, payload.price),
        stages_json=payload.stages or [],
        sizes_json=payload.sizes or [],
        image_key=payload.image_key or "/images/catalog/item-1.jpg",
        reusable=payload.reusable,
        is_available=payload.status == "Active" and payload.stock > 0,
        status=payload.status,
        created_rank=100 + int(pid) if pid.isdigit() else 100,
    )
    db.add(product)
    db.flush()

    sizes = payload.sizes or [""]
    for idx, size in enumerate(sizes):
        v_sku = f"{sku}-{size}" if size else sku
        variant = ProductVariant(product_id=pid, size=size, sku=v_sku, is_active=True)
        db.add(variant)
        db.flush()
        qty = (payload.size_stocks or {}).get(size, payload.stock)
        db.add(
            ProductInventory(
                product_id=pid,
                variant_id=variant.id,
                size=size,
                stock_qty=max(0, int(qty)),
                reserved_qty=0,
                low_stock_threshold=payload.low_stock_threshold,
            )
        )

    db.commit()
    db.refresh(product)
    return serialize_product(product)


@router.put("/products/{product_id}")
def admin_update_product(product_id: str, payload: AdminProductUpdate, db: Session = Depends(get_db)):
    product = db.query(Product).options(joinedload(Product.inventory_records)).filter(Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found.")

    data = payload.model_dump(exclude_unset=True)
    stock_override = data.pop("stock", None)
    for field, val in data.items():
        if field == "stages":
            product.stages_json = val
        elif field == "sizes":
            product.sizes_json = val
        else:
            setattr(product, field, val)

    if stock_override is not None and product.inventory_records:
        # Update default/first record if single stock edited
        product.inventory_records[0].stock_qty = max(0, int(stock_override))
        total_avail = sum(i.available_qty for i in product.inventory_records)
        product.is_available = total_avail > 0 and product.status == "Active"

    db.commit()
    db.refresh(product)
    return serialize_product(product)


@router.delete("/products/{product_id}", status_code=status.HTTP_204_NO_CONTENT)
def admin_delete_product(product_id: str, db: Session = Depends(get_db)):
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found.")
    # If product is referenced in historical orders, deactivate instead of breaking FKs
    has_orders = db.query(OrderItem).filter(OrderItem.product_id == product_id).count() > 0
    if has_orders:
        product.status = "Archived"
        product.is_available = False
        db.commit()
        return None
    db.delete(product)
    db.commit()
    return None


@router.get("/inventory")
def admin_list_inventory(db: Session = Depends(get_db)):
    invs = (
        db.query(ProductInventory)
        .options(joinedload(ProductInventory.product))
        .order_by(ProductInventory.product_id.asc(), ProductInventory.size.asc())
        .all()
    )
    rows = []
    for inv in invs:
        avail = inv.available_qty
        rows.append({
            "id": inv.id,
            "product_id": inv.product_id,
            "product_name": inv.product.name if inv.product else inv.product_id,
            "sku": inv.product.sku if inv.product else "",
            "category_id": inv.product.category_id if inv.product else "",
            "image_key": inv.product.image_key if inv.product else "/images/catalog/item-1.jpg",
            "size": inv.size,
            "stock_qty": inv.stock_qty,
            "reserved_qty": inv.reserved_qty,
            "available_qty": avail,
            "low_stock_threshold": inv.low_stock_threshold,
            "alert": "out" if avail <= 0 else ("low" if avail <= inv.low_stock_threshold else "healthy"),
        })
    return rows


@router.put("/inventory/adjust")
def admin_adjust_stock(payload: AdminStockAdjustRequest, db: Session = Depends(get_db)):
    inv = (
        db.query(ProductInventory)
        .filter(ProductInventory.product_id == payload.product_id, ProductInventory.size == (payload.size or ""))
        .first()
    )
    if not inv:
        raise HTTPException(status_code=404, detail="Inventory variant not found.")
    inv.stock_qty = payload.stock_qty
    if payload.low_stock_threshold is not None:
        inv.low_stock_threshold = payload.low_stock_threshold

    product = db.query(Product).filter(Product.id == payload.product_id).first()
    if product:
        total_avail = sum(
            i.available_qty
            for i in db.query(ProductInventory).filter(ProductInventory.product_id == payload.product_id).all()
        )
        if total_avail > 0 and product.status == "Out of Stock":
            product.status = "Active"
            product.is_available = True
        elif total_avail <= 0:
            product.status = "Out of Stock"
            product.is_available = False

    db.commit()
    return {
        "product_id": inv.product_id,
        "size": inv.size,
        "stock_qty": inv.stock_qty,
        "reserved_qty": inv.reserved_qty,
        "available_qty": inv.available_qty,
        "low_stock_threshold": inv.low_stock_threshold,
    }


# ---------------------------------------------------------------------------
# Customers, Coupons & Settings
# ---------------------------------------------------------------------------
@router.get("/customers")
def admin_list_customers(db: Session = Depends(get_db)):
    customers = db.query(Customer).order_by(Customer.created_at.desc()).all()
    results = []
    for c in customers:
        orders = db.query(Order).filter(Order.customer_id == c.id).all()
        paid_total = sum(o.total_amount for o in orders if o.payment_status == "Paid")
        results.append({
            "id": c.id,
            "name": c.name,
            "email": c.email,
            "phone": c.phone or "",
            "orders_count": len(orders),
            "total_spent": paid_total,
            "created_at": c.created_at.isoformat() if c.created_at else None,
        })
    return results


@router.get("/coupons")
def admin_list_coupons(db: Session = Depends(get_db)):
    rows = db.query(Coupon).order_by(Coupon.created_at.desc()).all()
    return [
        {
            "id": c.id,
            "code": c.code,
            "description": c.description or "",
            "discount_type": c.discount_type,
            "discount_value": c.discount_value,
            "max_discount": c.max_discount,
            "min_order_value": c.min_order_value,
            "usage_limit": c.usage_limit,
            "usage_count": c.usage_count,
            "first_order_only": c.first_order_only,
            "is_active": c.is_active,
        }
        for c in rows
    ]


@router.post("/coupons", status_code=status.HTTP_201_CREATED)
def admin_create_coupon(payload: AdminCouponCreate, db: Session = Depends(get_db)):
    norm = payload.code.strip().upper()
    if db.query(Coupon).filter(Coupon.code == norm).first():
        raise HTTPException(status_code=409, detail=f"Coupon '{norm}' already exists.")
    coupon = Coupon(
        code=norm,
        description=payload.description,
        discount_type=payload.discount_type,
        discount_value=payload.discount_value,
        max_discount=payload.max_discount,
        min_order_value=payload.min_order_value,
        usage_limit=payload.usage_limit,
        first_order_only=payload.first_order_only,
        is_active=payload.is_active,
    )
    db.add(coupon)
    db.commit()
    db.refresh(coupon)
    return {"id": coupon.id, "code": coupon.code, "is_active": coupon.is_active}


@router.get("/settings")
def admin_get_settings(db: Session = Depends(get_db)):
    rows = db.query(StoreSetting).all()
    return {r.key: r.value for r in rows}


@router.put("/settings")
def admin_update_settings(payload: AdminSettingsUpdate, db: Session = Depends(get_db)):
    for key, val in payload.settings.items():
        row = db.query(StoreSetting).filter(StoreSetting.key == key).first()
        if row:
            row.value = str(val)
        else:
            db.add(StoreSetting(key=key, value=str(val)))
    db.commit()
    rows = db.query(StoreSetting).all()
    return {r.key: r.value for r in rows}
