from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from ..config import settings
from ..database import get_db
from ..models import AdminUser, Customer
from ..schemas import (
    CustomerProfileUpdate,
    CustomerRegisterRequest,
    CustomerSyncRequest,
    LoginRequest,
)
from ..security import (
    create_access_token,
    get_current_admin,
    get_current_customer,
    hash_password,
    rate_limit,
    verify_password,
)

router = APIRouter(prefix="/api/auth", tags=["Authentication"])


def _serialize_customer(c: Customer) -> dict:
    return {
        "id": c.id,
        "name": c.name,
        "email": c.email,
        "phone": c.phone or "",
        "role": "customer",
        "journey_profile": c.journey_profile,
        "selected_stage": c.selected_stage,
        "cart": c.cart_json or [],
        "wishlist": c.wishlist_json or [],
        "owned": c.owned_json or [],
        "checked": c.checked_json or {},
        "registry": c.registry_json or {"name": "", "event": "Baby Shower", "items": []},
        "created_at": c.created_at.isoformat() if c.created_at else None,
    }


def _serialize_admin(a: AdminUser) -> dict:
    return {
        "id": a.id,
        "name": a.name,
        "email": a.email,
        "role": a.role,
        "token_role": "admin",
        "avatar": "/images/kuttykoodu-icon.png",
        "last_login_at": a.last_login_at.isoformat() if a.last_login_at else None,
    }


@router.post(
    "/register",
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(rate_limit("auth_register", settings.RATE_LIMIT_AUTH_PER_MIN))],
)
def register_customer(payload: CustomerRegisterRequest, db: Session = Depends(get_db)):
    existing = db.query(Customer).filter(Customer.email == payload.email).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists. Please sign in instead.",
        )

    customer = Customer(
        name=payload.name.strip(),
        email=payload.email,
        phone=payload.phone,
        password_hash=hash_password(payload.password),
        is_active=True,
        cart_json=[],
        wishlist_json=[],
        owned_json=[],
        checked_json={},
        registry_json={"name": "", "event": "Baby Shower", "items": []},
    )
    db.add(customer)
    db.commit()
    db.refresh(customer)

    token = create_access_token(str(customer.id), "customer", customer.email)
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": _serialize_customer(customer),
    }


@router.post(
    "/login",
    dependencies=[Depends(rate_limit("auth_login", settings.RATE_LIMIT_AUTH_PER_MIN))],
)
def login_customer(payload: LoginRequest, db: Session = Depends(get_db)):
    customer = db.query(Customer).filter(Customer.email == payload.email).first()
    if not customer or not verify_password(payload.password, customer.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )
    if not customer.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="This account has been deactivated. Please contact support.",
        )

    token = create_access_token(str(customer.id), "customer", customer.email)
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": _serialize_customer(customer),
    }


@router.get("/me")
def get_me(customer: Customer = Depends(get_current_customer)):
    return _serialize_customer(customer)


@router.put("/me")
def update_me(
    payload: CustomerProfileUpdate,
    customer: Customer = Depends(get_current_customer),
    db: Session = Depends(get_db),
):
    if payload.name is not None:
        customer.name = payload.name.strip()
    if payload.phone is not None:
        customer.phone = payload.phone
    if payload.journey_profile is not None:
        customer.journey_profile = payload.journey_profile
    if payload.selected_stage is not None:
        customer.selected_stage = payload.selected_stage
    db.commit()
    db.refresh(customer)
    return _serialize_customer(customer)


@router.post("/sync")
def sync_local_state(
    payload: CustomerSyncRequest,
    customer: Customer = Depends(get_current_customer),
    db: Session = Depends(get_db),
):
    """Safely merges browser localStorage state (cart/wishlist/owned/registry/journey) into DB."""
    if payload.cart is not None:
        # Merge by (id, size), taking max qty so local items aren't lost
        merged: dict[tuple[str, str], dict] = {}
        for item in (customer.cart_json or []):
            key = (str(item.get("id", "")), str(item.get("size", "")))
            if key[0]:
                merged[key] = {"id": key[0], "size": key[1], "qty": int(item.get("qty", 1))}
        for item in payload.cart:
            key = (str(item.get("id", "")), str(item.get("size", "")))
            if not key[0]:
                continue
            qty = max(1, min(99, int(item.get("qty", 1))))
            if key in merged:
                merged[key]["qty"] = max(merged[key]["qty"], qty)
            else:
                merged[key] = {"id": key[0], "size": key[1], "qty": qty}
        customer.cart_json = list(merged.values())

    if payload.wishlist is not None:
        customer.wishlist_json = list(dict.fromkeys([*(customer.wishlist_json or []), *[str(x) for x in payload.wishlist]]))
    if payload.owned is not None:
        customer.owned_json = list(dict.fromkeys([*(customer.owned_json or []), *[str(x) for x in payload.owned]]))
    if payload.checked is not None:
        merged_checked = dict(customer.checked_json or {})
        for k, v in payload.checked.items():
            if isinstance(v, list):
                merged_checked[k] = list(dict.fromkeys([*(merged_checked.get(k) or []), *[str(x) for x in v]]))
        customer.checked_json = merged_checked
    if payload.registry is not None and isinstance(payload.registry, dict):
        cur_reg = customer.registry_json or {"name": "", "event": "Baby Shower", "items": []}
        incoming_items = payload.registry.get("items") or []
        if not cur_reg.get("items") and incoming_items:
            customer.registry_json = payload.registry
        elif payload.registry.get("name") and not cur_reg.get("name"):
            customer.registry_json = {**cur_reg, "name": payload.registry["name"], "event": payload.registry.get("event", cur_reg.get("event", "Baby Shower"))}
    if payload.journey_profile is not None and not customer.journey_profile:
        customer.journey_profile = payload.journey_profile
    if payload.selected_stage is not None and not customer.selected_stage:
        customer.selected_stage = payload.selected_stage

    db.commit()
    db.refresh(customer)
    return _serialize_customer(customer)


@router.post("/cart")
def replace_cart(
    items: list[dict],
    customer: Customer = Depends(get_current_customer),
    db: Session = Depends(get_db),
):
    sanitized = []
    for x in items[:50]:
        pid = str(x.get("id", "")).strip()
        if not pid:
            continue
        sanitized.append({
            "id": pid,
            "size": str(x.get("size", "")).strip(),
            "qty": max(1, min(99, int(x.get("qty", 1)))),
        })
    customer.cart_json = sanitized
    db.commit()
    return {"cart": customer.cart_json}


@router.post("/wishlist")
def replace_wishlist(
    ids: list[str],
    customer: Customer = Depends(get_current_customer),
    db: Session = Depends(get_db),
):
    customer.wishlist_json = list(dict.fromkeys(str(x) for x in ids[:200]))
    db.commit()
    return {"wishlist": customer.wishlist_json}


# ---------------------------------------------------------------------------
# Admin Authentication
# ---------------------------------------------------------------------------
@router.post(
    "/admin/login",
    dependencies=[Depends(rate_limit("admin_login", settings.RATE_LIMIT_AUTH_PER_MIN))],
)
def login_admin(payload: LoginRequest, db: Session = Depends(get_db)):
    admin = db.query(AdminUser).filter(AdminUser.email == payload.email).first()
    if not admin or not verify_password(payload.password, admin.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid admin email or password.",
        )
    if not admin.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin account is disabled.",
        )
    admin.last_login_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(admin)

    token = create_access_token(str(admin.id), "admin", admin.email)
    return {
        "access_token": token,
        "token_type": "bearer",
        "admin": _serialize_admin(admin),
    }


@router.get("/admin/me")
def get_admin_me(admin: AdminUser = Depends(get_current_admin)):
    return _serialize_admin(admin)
