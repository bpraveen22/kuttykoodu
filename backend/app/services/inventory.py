from fastapi import HTTPException
from sqlalchemy.orm import Session
from ..models import Order, Product, ProductInventory


def _sync_product_availability(db: Session, product_id: str):
    """Updates Product.is_available / status when total stock hits zero or recovers."""
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product or product.status == "Draft":
        return
    invs = db.query(ProductInventory).filter(ProductInventory.product_id == product_id).all()
    total_available = sum(i.available_qty for i in invs)
    if total_available <= 0:
        product.is_available = False
        product.status = "Out of Stock"
    else:
        product.is_available = True
        if product.status == "Out of Stock":
            product.status = "Active"


def reserve_stock_for_order(db: Session, order: Order):
    """
    Holds stock in reserved_qty while Razorpay payment is pending.
    Safe against duplicate calls via order.inventory_reserved flag.
    """
    if order.inventory_reserved or order.inventory_deducted:
        return

    affected_products = set()
    for item in order.items:
        q = db.query(ProductInventory).filter(
            ProductInventory.product_id == item.product_id,
            ProductInventory.size == (item.size or ""),
        )
        inv = q.with_for_update().first()
        if not inv or inv.available_qty < item.quantity:
            avail = inv.available_qty if inv else 0
            raise HTTPException(
                status_code=400,
                detail=f"Insufficient stock for {item.product_name}{f' ({item.size})' if item.size else ''}. Available: {avail}.",
            )
        inv.reserved_qty = (inv.reserved_qty or 0) + item.quantity
        affected_products.add(item.product_id)

    order.inventory_reserved = True
    order.inventory_restored = False
    for pid in affected_products:
        _sync_product_availability(db, pid)


def release_reserved_stock_for_order(db: Session, order: Order):
    """Releases reserved_qty when a pending online payment fails or is cancelled."""
    if not order.inventory_reserved or order.inventory_deducted:
        return

    affected_products = set()
    for item in order.items:
        inv = (
            db.query(ProductInventory)
            .filter(
                ProductInventory.product_id == item.product_id,
                ProductInventory.size == (item.size or ""),
            )
            .with_for_update()
            .first()
        )
        if inv:
            inv.reserved_qty = max(0, (inv.reserved_qty or 0) - item.quantity)
            affected_products.add(item.product_id)

    order.inventory_reserved = False
    order.inventory_restored = True
    for pid in affected_products:
        _sync_product_availability(db, pid)


def commit_stock_for_order(db: Session, order: Order):
    """
    Permanently deducts stock_qty on order confirmation (COD creation or verified Razorpay payment).
    Idempotent via order.inventory_deducted flag.
    """
    if order.inventory_deducted:
        return

    affected_products = set()
    for item in order.items:
        inv = (
            db.query(ProductInventory)
            .filter(
                ProductInventory.product_id == item.product_id,
                ProductInventory.size == (item.size or ""),
            )
            .with_for_update()
            .first()
        )
        if not inv:
            raise HTTPException(
                status_code=400,
                detail=f"Inventory record missing for {item.product_name}.",
            )
        if order.inventory_reserved:
            inv.reserved_qty = max(0, (inv.reserved_qty or 0) - item.quantity)
        elif inv.available_qty < item.quantity:
            raise HTTPException(
                status_code=400,
                detail=f"Insufficient stock for {item.product_name}{f' ({item.size})' if item.size else ''}. Available: {inv.available_qty}.",
            )
        inv.stock_qty = max(0, (inv.stock_qty or 0) - item.quantity)
        affected_products.add(item.product_id)

    order.inventory_reserved = False
    order.inventory_deducted = True
    order.inventory_restored = False
    for pid in affected_products:
        _sync_product_availability(db, pid)


def restore_stock_for_cancelled_order(db: Session, order: Order):
    """Restores physical stock_qty or releases reserved_qty when an order is cancelled/returned."""
    if order.inventory_reserved and not order.inventory_deducted:
        release_reserved_stock_for_order(db, order)
        return

    if not order.inventory_deducted or order.inventory_restored:
        return

    affected_products = set()
    for item in order.items:
        inv = (
            db.query(ProductInventory)
            .filter(
                ProductInventory.product_id == item.product_id,
                ProductInventory.size == (item.size or ""),
            )
            .with_for_update()
            .first()
        )
        if inv:
            inv.stock_qty = (inv.stock_qty or 0) + item.quantity
            affected_products.add(item.product_id)

    order.inventory_restored = True
    for pid in affected_products:
        _sync_product_availability(db, pid)
