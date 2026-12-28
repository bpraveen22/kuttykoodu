import hashlib
import hmac
import json
import os
import sys
from pathlib import Path
from unittest.mock import patch

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

BACKEND_DIR = Path(__file__).resolve().parent.parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

# Use isolated in-memory SQLite DB for tests
from app.config import settings
from app.database import Base, get_db
from app.main import app
from app.models import Product, ProductInventory
from app.security import rate_limiter
from app.services.seed import seed_database


@pytest.fixture()
def test_env(monkeypatch):
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    TestingSession = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    Base.metadata.create_all(bind=engine)

    db = TestingSession()
    seed_database(db)
    # Seed again to verify idempotency (no duplicates)
    seed_database(db)
    db.close()

    def override_get_db():
        s = TestingSession()
        try:
            yield s
        finally:
            s.close()

    app.dependency_overrides[get_db] = override_get_db
    rate_limiter.reset()

    # Configure test-only Razorpay secrets (never used in production)
    monkeypatch.setattr(settings, "RAZORPAY_KEY_ID", "rzp_test_unit_key123")
    monkeypatch.setattr(settings, "RAZORPAY_KEY_SECRET", "unit_test_secret_abc987")
    monkeypatch.setattr(settings, "RAZORPAY_WEBHOOK_SECRET", "unit_test_webhook_xyz456")

    # Stub only external Razorpay network call; backend crypto/state logic runs for real!
    def fake_create_order(amount_inr, receipt, notes=None):
        return {
            "id": f"order_test_{receipt.replace('-', '')[:14]}",
            "amount": amount_inr * 100,
            "currency": "INR",
            "receipt": receipt,
        }

    with patch("app.routers.checkout.create_razorpay_order", side_effect=fake_create_order), \
         patch("app.routers.payments.create_razorpay_order", side_effect=fake_create_order), \
         patch("app.routers.checkout.fetch_razorpay_payment", return_value=None):
        with TestClient(app) as client:
            yield client, TestingSession

    app.dependency_overrides.clear()


def _sign_payment(order_id: str, payment_id: str) -> str:
    body = f"{order_id}|{payment_id}".encode("utf-8")
    return hmac.new(settings.RAZORPAY_KEY_SECRET.encode("utf-8"), body, hashlib.sha256).hexdigest()


def _sign_webhook(raw_body: bytes) -> str:
    return hmac.new(settings.RAZORPAY_WEBHOOK_SECRET.encode("utf-8"), raw_body, hashlib.sha256).hexdigest()


def _customer_auth(client, email="priya@example.com", name="Priya Sharma"):
    res = client.post(
        "/api/auth/register",
        json={"name": name, "email": email, "password": "password123", "phone": "9840123456"},
    )
    assert res.status_code == 201, res.text
    token = res.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}, res.json()["user"]


def _admin_auth(client):
    res = client.post(
        "/api/auth/admin/login",
        json={"email": settings.DEFAULT_ADMIN_EMAIL, "password": settings.DEFAULT_ADMIN_PASSWORD},
    )
    assert res.status_code == 200, res.text
    return {"Authorization": f"Bearer {res.json()['access_token']}"}


def _address(pin="600040", email="priya@example.com"):
    return {
        "full_name": "Priya Sharma",
        "mobile": "9840123456",
        "email": email,
        "apartment": "Flat 4B, Nest Residency",
        "street": "12 Anna Nagar Main Road",
        "landmark": "Near Tower Park",
        "city": "Chennai",
        "state": "Tamil Nadu",
        "pincode": pin,
    }


def test_seed_catalog_and_rbac(test_env):
    client, Session = test_env
    res = client.get("/api/catalog/products")
    assert res.status_code == 200
    assert len(res.json()) == 64

    cats = client.get("/api/catalog/categories").json()
    assert len(cats) == 12

    # Customer cannot access admin routes
    cust_headers, _ = _customer_auth(client)
    assert client.get("/api/admin/dashboard", headers=cust_headers).status_code == 403
    assert client.get("/api/admin/dashboard").status_code == 401

    # Admin can access admin routes
    admin_headers = _admin_auth(client)
    assert client.get("/api/admin/dashboard", headers=admin_headers).status_code == 200


def test_server_side_pricing_coupon_and_delivery(test_env):
    client, _ = test_env
    # Item 9 = ₹299 (below ₹999 free delivery -> ₹79 delivery)
    q1 = client.post("/api/checkout/quote", json={"items": [{"product_id": "9", "qty": 1, "price": 1}]})
    assert q1.status_code == 200
    d1 = q1.json()
    assert d1["subtotal"] == 299  # Ignored fake price=1!
    assert d1["delivery_charge"] == 79
    assert d1["total_amount"] == 378

    # Item 2 (Maternity dress size M) = ₹1499 + NESTLOVE (15% off = ₹225) -> ₹1274 (free delivery)
    q2 = client.post(
        "/api/checkout/quote",
        json={"items": [{"product_id": "2", "size": "M", "qty": 1}], "coupon_code": "NESTLOVE"},
    )
    assert q2.status_code == 200
    d2 = q2.json()
    assert d2["subtotal"] == 1499
    assert d2["coupon_discount"] == 225
    assert d2["delivery_charge"] == 0
    assert d2["total_amount"] == 1274

    # Size-required product missing size fails validation
    bad_size = client.post("/api/checkout/quote", json={"items": [{"product_id": "2", "qty": 1}]})
    assert bad_size.status_code == 400


def test_cod_lifecycle_idempotency_and_revenue(test_env):
    client, Session = test_env
    cust_headers, _ = _customer_auth(client)
    admin_headers = _admin_auth(client)

    with Session() as s:
        before_stock = s.query(ProductInventory).filter_by(product_id="5", size="0-3M").first().stock_qty

    payload = {
        "items": [
            {"product_id": "5", "size": "0-3M", "qty": 2},
            {"product_id": "19", "size": "", "qty": 1},
        ],
        "address": _address(),
        "idempotency_key": "idem-cod-001",
        "save_address": True,
    }
    res1 = client.post("/api/checkout/cod", json=payload, headers=cust_headers)
    assert res1.status_code == 201, res1.text
    order = res1.json()["order"]
    assert order["payment_method"] == "COD"
    assert order["payment_status"] == "Pending"
    assert order["order_status"] == "Confirmed"
    assert order["total_amount"] == 599 * 2 + 349  # ₹1547, free delivery

    # Duplicate click returns same order, does NOT double-deduct stock
    res2 = client.post("/api/checkout/cod", json=payload, headers=cust_headers)
    assert res2.status_code == 201
    assert res2.json()["duplicate"] is True
    assert res2.json()["order"]["id"] == order["id"]

    with Session() as s:
        after_stock = s.query(ProductInventory).filter_by(product_id="5", size="0-3M").first().stock_qty
    assert after_stock == before_stock - 2

    # Pending COD must NOT be counted as collected revenue!
    dash_before = client.get("/api/admin/dashboard", headers=admin_headers).json()
    assert dash_before["total_collected_revenue"] == 0
    assert dash_before["pending_cod_amount"] == order["total_amount"]

    # Admin marks COD cash collected -> NOW counted in collected revenue
    col = client.post(
        f"/api/admin/orders/{order['id']}/cod-collect",
        json={"note": "Cash received by delivery partner"},
        headers=admin_headers,
    )
    assert col.status_code == 200
    assert col.json()["payment_status"] == "Paid"
    assert col.json()["order_status"] == "Delivered"

    dash_after = client.get("/api/admin/dashboard", headers=admin_headers).json()
    assert dash_after["total_collected_revenue"] == order["total_amount"]
    assert dash_after["cod_collected_revenue"] == order["total_amount"]
    assert dash_after["pending_cod_amount"] == 0

    # Customer saved address was persisted
    addrs = client.get("/api/addresses", headers=cust_headers).json()
    assert len(addrs) == 1
    assert addrs[0]["pincode"] == "600040"


def test_cod_restrictions(test_env):
    client, _ = test_env
    admin_headers = _admin_auth(client)

    # Restrict COD max value to ₹1000 and PIN code to 600001
    client.put(
        "/api/admin/settings",
        json={"settings": {"cod_max_order_value": "1000", "cod_allowed_pincodes": "600001"}},
        headers=admin_headers,
    )
    # Over max value rejected
    r_high = client.post(
        "/api/checkout/cod",
        json={"items": [{"product_id": "2", "size": "M", "qty": 1}], "address": _address("600001")},
    )
    assert r_high.status_code == 400
    # Disallowed PIN rejected
    r_pin = client.post(
        "/api/checkout/cod",
        json={"items": [{"product_id": "19", "qty": 1}], "address": _address("560001")},
    )
    assert r_pin.status_code == 400


def test_razorpay_verify_duplicate_callback_and_webhook(test_env):
    client, Session = test_env
    cust_headers, _ = _customer_auth(client)
    admin_headers = _admin_auth(client)

    with Session() as s:
        inv_before = s.query(ProductInventory).filter_by(product_id="2", size="L").first()
        orig_stock = inv_before.stock_qty

    create_res = client.post(
        "/api/checkout/razorpay/order",
        json={
            "items": [{"product_id": "2", "size": "L", "qty": 2}],
            "address": _address(),
            "coupon_code": "BUMP20",
        },
        headers=cust_headers,
    )
    assert create_res.status_code == 201, create_res.text
    order = create_res.json()["order"]
    rzp = create_res.json()["razorpay"]
    assert order["order_status"] == "Pending Payment"
    assert order["payment_status"] == "Pending"
    assert "key_secret" not in json.dumps(create_res.json()).lower()
    assert order["total_amount"] == 1499 * 2 - 200  # ₹2798

    # Stock reserved while pending
    with Session() as s:
        inv = s.query(ProductInventory).filter_by(product_id="2", size="L").first()
        assert inv.reserved_qty == 2
        assert inv.stock_qty == orig_stock

    # Invalid signature must be rejected!
    bad = client.post(
        "/api/checkout/razorpay/verify",
        json={
            "order_id": order["id"],
            "razorpay_order_id": rzp["razorpay_order_id"],
            "razorpay_payment_id": "pay_fake_001",
            "razorpay_signature": "deadbeef" * 8,
        },
    )
    assert bad.status_code == 400

    # Valid signature confirms payment & deducts stock once
    sig = _sign_payment(rzp["razorpay_order_id"], "pay_test_001")
    ok1 = client.post(
        "/api/checkout/razorpay/verify",
        json={
            "order_id": order["id"],
            "razorpay_order_id": rzp["razorpay_order_id"],
            "razorpay_payment_id": "pay_test_001",
            "razorpay_signature": sig,
        },
    )
    assert ok1.status_code == 200
    assert ok1.json()["verified"] is True
    assert ok1.json()["order"]["order_status"] == "Confirmed"
    assert ok1.json()["order"]["payment_status"] == "Paid"

    # Duplicate callback must NOT double-deduct
    ok2 = client.post(
        "/api/checkout/razorpay/verify",
        json={
            "order_id": order["id"],
            "razorpay_order_id": rzp["razorpay_order_id"],
            "razorpay_payment_id": "pay_test_001",
            "razorpay_signature": sig,
        },
    )
    assert ok2.status_code == 200
    assert ok2.json()["newly_confirmed"] is False

    with Session() as s:
        inv = s.query(ProductInventory).filter_by(product_id="2", size="L").first()
        assert inv.reserved_qty == 0
        assert inv.stock_qty == orig_stock - 2

    # Revenue analytics includes this paid online order
    rev = client.get("/api/admin/analytics/revenue", headers=admin_headers).json()
    assert rev["online_revenue"] == order["total_amount"]


def test_razorpay_failure_retry_and_webhook_without_browser(test_env):
    client, Session = test_env
    cust_headers, _ = _customer_auth(client, email="meera@example.com", name="Meera K")

    # 1. Create pending online order
    res = client.post(
        "/api/checkout/razorpay/order",
        json={"items": [{"product_id": "19", "qty": 1}], "address": _address(email="meera@example.com")},
        headers=cust_headers,
    )
    order = res.json()["order"]
    with Session() as s:
        orig_stock = s.query(ProductInventory).filter_by(product_id="19", size="").first().stock_qty
        assert s.query(ProductInventory).filter_by(product_id="19", size="").first().reserved_qty == 1

    # 2. Simulate popup closed / cancelled -> releases reserved stock
    fail_res = client.post(
        "/api/checkout/razorpay/failure",
        json={"order_id": order["id"], "cancelled": True, "description": "User closed checkout modal"},
    )
    assert fail_res.status_code == 200
    assert fail_res.json()["order"]["payment_status"] == "Cancelled"
    with Session() as s:
        assert s.query(ProductInventory).filter_by(product_id="19", size="").first().reserved_qty == 0

    # 3. Retry payment -> re-reserves stock & gets new Razorpay order
    retry_res = client.post(f"/api/payments/retry/{order['id']}", headers=cust_headers)
    assert retry_res.status_code == 200
    new_rzp_id = retry_res.json()["razorpay"]["razorpay_order_id"]
    with Session() as s:
        assert s.query(ProductInventory).filter_by(product_id="19", size="").first().reserved_qty == 1

    # 4. Simulate browser closing right after payment: ONLY webhook arrives!
    wh_payload = {
        "event": "payment.captured",
        "payload": {
            "payment": {
                "entity": {
                    "id": "pay_wh_999",
                    "order_id": new_rzp_id,
                    "amount": order["total_amount"] * 100,
                    "status": "captured",
                }
            }
        },
    }
    raw = json.dumps(wh_payload).encode("utf-8")
    # Bad webhook signature rejected
    assert client.post(
        "/api/payments/razorpay/webhook",
        content=raw,
        headers={"Content-Type": "application/json", "X-Razorpay-Signature": "wrong"},
    ).status_code == 400

    # Valid webhook confirms order!
    wh1 = client.post(
        "/api/payments/razorpay/webhook",
        content=raw,
        headers={
            "Content-Type": "application/json",
            "X-Razorpay-Signature": _sign_webhook(raw),
            "X-Razorpay-Event-Id": "evt_unique_999",
        },
    )
    assert wh1.status_code == 200
    assert wh1.json()["status"] == "ok"

    # Duplicate webhook ignored!
    wh2 = client.post(
        "/api/payments/razorpay/webhook",
        content=raw,
        headers={
            "Content-Type": "application/json",
            "X-Razorpay-Signature": _sign_webhook(raw),
            "X-Razorpay-Event-Id": "evt_unique_999",
        },
    )
    assert wh2.status_code == 200
    assert wh2.json()["status"] == "duplicate_ignored"

    # Verify order confirmed & stock deducted exactly once
    my_orders = client.get("/api/orders/my", headers=cust_headers).json()
    assert my_orders[0]["order_status"] == "Confirmed"
    assert my_orders[0]["payment_status"] == "Paid"
    with Session() as s:
        inv = s.query(ProductInventory).filter_by(product_id="19", size="").first()
        assert inv.reserved_qty == 0
        assert inv.stock_qty == orig_stock - 1


def test_cancel_restore_stock_out_of_stock_and_invoice(test_env):
    client, Session = test_env
    cust_headers, _ = _customer_auth(client)
    other_headers, _ = _customer_auth(client, email="other@example.com", name="Other User")

    # Set product 19 stock to 1
    with Session() as s:
        inv = s.query(ProductInventory).filter_by(product_id="19", size="").first()
        inv.stock_qty = 1
        s.commit()

    # Buying qty 2 fails out-of-stock check
    oos = client.post(
        "/api/checkout/cod",
        json={"items": [{"product_id": "19", "qty": 2}], "address": _address()},
        headers=cust_headers,
    )
    assert oos.status_code == 400
    assert "Only 1 left" in oos.json()["detail"]

    # Buying qty 1 succeeds
    ok = client.post(
        "/api/checkout/cod",
        json={"items": [{"product_id": "19", "qty": 1}], "address": _address()},
        headers=cust_headers,
    )
    assert ok.status_code == 201
    oid = ok.json()["order"]["id"]

    # Another customer cannot view or cancel this order!
    assert client.get(f"/api/orders/lookup/{oid}", headers=other_headers).status_code == 403
    assert client.post(f"/api/orders/{oid}/cancel", json={"reason": "hijack"}, headers=other_headers).status_code == 403

    # Invoice works for owner
    inv_res = client.get(f"/api/orders/{oid}/invoice", headers=cust_headers)
    assert inv_res.status_code == 200
    assert inv_res.json()["invoice_number"] == f"INV-{oid}"

    # Cancel restores stock
    can = client.post(f"/api/orders/{oid}/cancel", json={"reason": "Changed mind"}, headers=cust_headers)
    assert can.status_code == 200
    assert can.json()["order_status"] == "Cancelled"
    with Session() as s:
        assert s.query(ProductInventory).filter_by(product_id="19", size="").first().stock_qty == 1


def test_razorpay_unconfigured_returns_503_and_keeps_stock(test_env, monkeypatch):
    client, Session = test_env
    monkeypatch.setattr(settings, "RAZORPAY_KEY_ID", "")
    monkeypatch.setattr(settings, "RAZORPAY_KEY_SECRET", "")

    with Session() as s:
        before = s.query(ProductInventory).filter_by(product_id="19", size="").first().reserved_qty

    res = client.post(
        "/api/checkout/razorpay/order",
        json={"items": [{"product_id": "19", "qty": 1}], "address": _address()},
    )
    assert res.status_code == 503
    assert "not configured" in res.json()["detail"].lower()

    with Session() as s:
        after = s.query(ProductInventory).filter_by(product_id="19", size="").first().reserved_qty
    assert after == before


def test_admin_product_inventory_return_and_refund_flows(test_env):
    client, _ = test_env
    cust_headers, _ = _customer_auth(client, email="ananya@example.com", name="Ananya R")
    admin_headers = _admin_auth(client)

    # Admin creates product under bath-care
    created = client.post(
        "/api/admin/products",
        json={
            "name": "Gentle Calendula Baby Oil",
            "category_id": "bath-care",
            "price": 549,
            "original_price": 699,
            "stock": 5,
            "status": "Active",
        },
        headers=admin_headers,
    )
    assert created.status_code == 201, created.text
    pid = created.json()["id"]

    # Adjust inventory
    adj = client.put(
        "/api/admin/inventory/adjust",
        json={"product_id": pid, "size": "", "stock_qty": 12, "low_stock_threshold": 5},
        headers=admin_headers,
    )
    assert adj.status_code == 200
    assert adj.json()["available_qty"] == 12

    # Place COD order -> deliver & collect -> customer requests return -> admin refunds
    ord_res = client.post(
        "/api/checkout/cod",
        json={"items": [{"product_id": pid, "qty": 1}], "address": _address(email="ananya@example.com")},
        headers=cust_headers,
    )
    assert ord_res.status_code == 201
    oid = ord_res.json()["order"]["id"]

    assert client.post(f"/api/admin/orders/{oid}/cod-collect", json={"note": "Cash paid"}, headers=admin_headers).status_code == 200
    ret = client.post(f"/api/orders/{oid}/return", json={"reason": "Damaged bottle cap"}, headers=cust_headers)
    assert ret.status_code == 200
    assert ret.json()["order_status"] == "Return Requested"

    ref = client.post(
        "/api/admin/refunds",
        json={"order_id": oid, "reason": "Approved return", "mark_processed": True},
        headers=admin_headers,
    )
    assert ref.status_code == 201
    assert ref.json()["status"] == "Processed"

    pay_overview = client.get("/api/admin/payments", headers=admin_headers).json()
    assert pay_overview["summary"]["total_refunds"] == ord_res.json()["order"]["total_amount"]

    # Archiving product with order history preserves FK integrity
    del_res = client.delete(f"/api/admin/products/{pid}", headers=admin_headers)
    assert del_res.status_code == 204
    archived = client.get(f"/api/catalog/products/{pid}").json()
    assert archived["status"] == "Archived"

