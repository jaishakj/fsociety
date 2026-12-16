import hashlib
import hmac
import json
from decimal import Decimal

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.core.config import settings
from app.db.base import Base
from app.db.session import get_db
from app.main import app
from app.modules.auth.models import User
from app.modules.orders.models import Order, OrderItem
from app.modules.orders.service import _test_mode_secret, compute_razorpay_signature
from app.modules.products.models import Category, Product, ProductImage, ProductStatus


@pytest.fixture()
def test_db():
    engine = create_engine(
        "sqlite:///:memory:",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    Base.metadata.create_all(
        engine,
        tables=[
            User.__table__,
            Category.__table__,
            Product.__table__,
            ProductImage.__table__,
            Order.__table__,
            OrderItem.__table__,
        ],
    )
    session_local = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)
    db = session_local()

    cat = Category(name="Saree", slug="saree")
    db.add(cat)
    db.flush()

    p1 = Product(
        name="Rosewood Floral Print Saree",
        slug="rosewood-floral-print-saree",
        price=Decimal("899.00"),
        currency="INR",
        category_id=cat.id,
        stock=6,
        status=ProductStatus.PUBLISHED,
    )
    p2 = Product(
        name="Lavender Lace Camisole",
        slug="lavender-lace-camisole",
        price=Decimal("599.00"),
        currency="INR",
        category_id=cat.id,
        stock=5,
        status=ProductStatus.PUBLISHED,
    )
    p3 = Product(
        name="Silk Bridal Saree",
        slug="silk-bridal-saree",
        price=Decimal("2020.00"),
        currency="INR",
        category_id=cat.id,
        stock=4,
        status=ProductStatus.PUBLISHED,
    )
    db.add_all([p1, p2, p3])
    db.commit()

    app.dependency_overrides[get_db] = lambda: db
    try:
        yield db, p1, p2, p3
    finally:
        app.dependency_overrides.clear()
        db.close()


def _base_customer_payload():
    return {
        "customer_email": "shopper@example.com",
        "recipient_name": "Ananya Iyer",
        "phone_number": "9876543210",
        "address_line_1": "42 Anna Salai, Teynampet",
        "address_line_2": "Near Gemini Circle",
        "city": "Chennai",
        "state_or_region": "Tamil Nadu",
        "postal_code": "600001",
        "country": "India",
    }


def test_cod_order_applies_49_fee_and_decrements_stock(test_db) -> None:
    db, p1, _, _ = test_db
    client = TestClient(app)

    payload = {
        **_base_customer_payload(),
        "items": [{"product_id": str(p1.id), "quantity": 1, "size": None}],
        "payment_method": "cod",
        "idempotency_key": "idem-cod-1",
    }
    resp = client.post("/api/v1/orders", json=payload)
    assert resp.status_code == 201
    data = resp.json()
    order = data["order"]
    assert data["razorpay"] is None
    assert order["order_number"].startswith("FS-")
    assert order["payment_status"] == "cod_pending"
    assert order["order_status"] == "confirmed"
    assert Decimal(order["subtotal_inr"]) == Decimal("899.00")
    assert Decimal(order["shipping_fee_inr"]) == Decimal("149.00")
    assert Decimal(order["cod_fee_inr"]) == Decimal("49.00")
    assert Decimal(order["total_inr"]) == Decimal("1097.00")

    db.refresh(p1)
    assert p1.stock == 5

    # Idempotency: repeating request returns the same order without double-decrementing stock
    retry_resp = client.post("/api/v1/orders", json=payload)
    assert retry_resp.status_code == 201
    assert retry_resp.json()["order"]["id"] == order["id"]
    db.refresh(p1)
    assert p1.stock == 5


def test_prepaid_order_test_mode_verify_and_fail_flow(test_db) -> None:
    db, p1, _, _ = test_db
    client = TestClient(app)

    payload = {
        **_base_customer_payload(),
        "items": [{"product_id": str(p1.id), "quantity": 1, "size": None}],
        "payment_method": "prepaid",
        "idempotency_key": "idem-prepaid-1",
    }
    resp = client.post("/api/v1/orders", json=payload)
    assert resp.status_code == 201
    body = resp.json()
    order = body["order"]
    rzp = body["razorpay"]
    assert order["payment_status"] == "pending"
    assert Decimal(order["total_inr"]) == Decimal("1048.00")  # 899 + 149
    assert rzp["gateway_mode"] == "test_simulated"
    assert rzp["amount_paise"] == 104800

    # Stock must NOT be decremented before payment verification
    db.refresh(p1)
    assert p1.stock == 6

    # Invalid signature must be rejected
    bad_verify = client.post(
        f"/api/v1/orders/{order['id']}/verify-payment",
        json={
            "razorpay_order_id": rzp["razorpay_order_id"],
            "razorpay_payment_id": "pay_fake_123",
            "razorpay_signature": "bad_signature_value",
        },
    )
    assert bad_verify.status_code == 400
    db.refresh(p1)
    assert p1.stock == 6

    # Mark failed -> stays unpaid, stock untouched
    fail_resp = client.post(
        f"/api/v1/orders/{order['id']}/fail-payment",
        json={"reason": "Cancelled by customer"},
    )
    assert fail_resp.status_code == 200
    assert fail_resp.json()["payment_status"] == "failed"

    # Retry -> returns to pending, then valid HMAC verifies and deducts stock
    retry_resp = client.post(f"/api/v1/orders/{order['id']}/retry-payment")
    assert retry_resp.status_code == 200
    sim_resp = client.post(f"/api/v1/orders/{order['id']}/simulate-test-payment")
    assert sim_resp.status_code == 200
    confirmed = sim_resp.json()
    assert confirmed["payment_status"] == "paid"
    assert confirmed["order_status"] == "confirmed"
    db.refresh(p1)
    assert p1.stock == 5


def test_promo_seiichi69_rules_and_shipping_recalculation(test_db) -> None:
    _, _p1, p2, p3 = test_db
    client = TestClient(app)

    # Below 699 -> rejected
    low_promo = client.post(
        "/api/v1/orders/promo/validate",
        json={"code": "seiichi69", "subtotal_inr": 599, "payment_method": "prepaid"},
    )
    assert low_promo.status_code == 200
    assert low_promo.json()["valid"] is False

    # 899 with SEIICHI69 -> 830 + 149 shipping = 979
    valid_promo = client.post(
        "/api/v1/orders/promo/validate",
        json={"code": "SEIICHI69", "subtotal_inr": 899, "payment_method": "prepaid"},
    )
    assert valid_promo.status_code == 200
    assert valid_promo.json()["valid"] is True
    assert Decimal(valid_promo.json()["discount_inr"]) == Decimal("69.00")
    assert Decimal(valid_promo.json()["total_inr"]) == Decimal("979.00")

    # Unknown code -> rejected
    bad_code = client.post(
        "/api/v1/orders/promo/validate",
        json={"code": "FAKE50", "subtotal_inr": 1500, "payment_method": "prepaid"},
    )
    assert bad_code.json()["valid"] is False

    # 2020 - 69 = 1951 (< 1999 threshold), so shipping of 149 is recalculated!
    order_resp = client.post(
        "/api/v1/orders",
        json={
            **_base_customer_payload(),
            "items": [{"product_id": str(p3.id), "quantity": 1, "size": None}],
            "payment_method": "prepaid",
            "promo_code": "SEIICHI69",
        },
    )
    assert order_resp.status_code == 201
    order = order_resp.json()["order"]
    assert Decimal(order["discount_inr"]) == Decimal("69.00")
    assert Decimal(order["shipping_fee_inr"]) == Decimal("149.00")
    assert Decimal(order["total_inr"]) == Decimal("2100.00")

    # 599 item with SEIICHI69 rejected on order creation
    rejected_order = client.post(
        "/api/v1/orders",
        json={
            **_base_customer_payload(),
            "items": [{"product_id": str(p2.id), "quantity": 1, "size": "M"}],
            "payment_method": "prepaid",
            "promo_code": "SEIICHI69",
        },
    )
    assert rejected_order.status_code == 422

    # Verify HMAC helper matches test mode expectation on p1
    sig = compute_razorpay_signature("order_test_abc", "pay_test_xyz", _test_mode_secret())
    assert len(sig) == 64


def test_razorpay_webhook_verifies_signature_and_marks_paid(test_db, monkeypatch) -> None:
    db, p1, _, _ = test_db
    monkeypatch.setattr(settings, "razorpay_webhook_secret", "whsec_test_123456")
    client = TestClient(app)

    create_resp = client.post(
        "/api/v1/orders",
        json={
            **_base_customer_payload(),
            "items": [{"product_id": str(p1.id), "quantity": 2, "size": None}],
            "payment_method": "prepaid",
        },
    )
    assert create_resp.status_code == 201
    rzp_order_id = create_resp.json()["razorpay"]["razorpay_order_id"]

    webhook_body = json.dumps(
        {
            "event": "payment.captured",
            "payload": {
                "payment": {
                    "entity": {
                        "id": "pay_live_999",
                        "order_id": rzp_order_id,
                    }
                }
            },
        }
    ).encode("utf-8")
    good_sig = hmac.new(b"whsec_test_123456", webhook_body, hashlib.sha256).hexdigest()

    bad_wh = client.post(
        "/api/v1/orders/webhook/razorpay",
        content=webhook_body,
        headers={"X-Razorpay-Signature": "wrong"},
    )
    assert bad_wh.status_code == 400

    ok_wh = client.post(
        "/api/v1/orders/webhook/razorpay",
        content=webhook_body,
        headers={"X-Razorpay-Signature": good_sig},
    )
    assert ok_wh.status_code == 200
    assert ok_wh.json() == {"status": "paid"}

    db.refresh(p1)
    assert p1.stock == 4


def test_exact_repro_cod_checkout_with_size_and_seiichi69(test_db) -> None:
    db, p1, _, _ = test_db
    dress = Product(
        name="Scarlet Coral Embroidered Tiered Mini Dress",
        slug="scarlet-coral-embroidered-tiered-mini-dress",
        price=Decimal("779.00"),
        currency="INR",
        category_id=p1.category_id,
        stock=4,
        status=ProductStatus.PUBLISHED,
    )
    db.add(dress)
    db.commit()

    client = TestClient(app)
    payload = {
        "items": [{"product_id": str(dress.id), "quantity": 1, "size": "M"}],
        "customer_email": "seiichi.na.osabe@gmail.com",
        "recipient_name": "seiichi (TEST ORDER)",
        "phone_number": "9488853317",
        "address_line_1": "TEST ORDER - DO NOT DISPATCH",
        "address_line_2": "TEST",
        "city": "Chennai",
        "state_or_region": "Tamil Nadu",
        "postal_code": "600001",
        "country": "India",
        "payment_method": "cod",
        "promo_code": "SEIICHI69",
        "idempotency_key": "chk_repro_seiichi_908",
    }

    resp = client.post("/api/v1/orders", json=payload)
    assert resp.status_code == 201
    order = resp.json()["order"]
    assert resp.json()["razorpay"] is None
    assert order["payment_method"] == "cod"
    assert order["payment_status"] == "cod_pending"
    assert order["order_status"] == "confirmed"
    assert order["promo_code"] == "SEIICHI69"
    assert Decimal(order["subtotal_inr"]) == Decimal("779.00")
    assert Decimal(order["discount_inr"]) == Decimal("69.00")
    assert Decimal(order["shipping_fee_inr"]) == Decimal("149.00")
    assert Decimal(order["cod_fee_inr"]) == Decimal("49.00")
    assert Decimal(order["total_inr"]) == Decimal("908.00")
    assert len(order["items"]) == 1
    assert order["items"][0]["size"] == "M"
    assert order["items"][0]["quantity"] == 1

    db.refresh(dress)
    assert dress.stock == 3

    # Re-submitting with same idempotency key does not duplicate or decrement again
    replay = client.post("/api/v1/orders", json=payload)
    assert replay.status_code == 201
    assert replay.json()["order"]["id"] == order["id"]
    db.refresh(dress)
    assert dress.stock == 3

    # Guest confirmation retrieval with customer email succeeds
    conf = client.get(
        f"/api/v1/orders/{order['order_number']}",
        params={"email": "seiichi.na.osabe@gmail.com"},
    )
    assert conf.status_code == 200
    assert conf.json()["total_inr"] == "908.00"


def test_checkout_payload_combinations_guest_vs_signed_in_and_invalid(
    test_db, monkeypatch
) -> None:
    db, p1, p2, _ = test_db
    dress = Product(
        name="Scarlet Coral Embroidered Tiered Mini Dress",
        slug="scarlet-coral-embroidered-tiered-mini-dress",
        price=Decimal("779.00"),
        currency="INR",
        category_id=p1.category_id,
        stock=5,
        status=ProductStatus.PUBLISHED,
    )
    db.add(dress)
    db.commit()

    client = TestClient(app)

    # 1. Guest COD + size + NO promo -> 779 + 149 + 49 = 977
    no_promo = client.post(
        "/api/v1/orders",
        json={
            **_base_customer_payload(),
            "items": [{"product_id": str(dress.id), "quantity": 1, "size": "M"}],
            "payment_method": "cod",
            "idempotency_key": "combo-no-promo",
        },
    )
    assert no_promo.status_code == 201
    assert Decimal(no_promo.json()["order"]["total_inr"]) == Decimal("977.00")

    # 2. Signed-in COD + size + promo
    from app.api.deps import get_optional_current_user

    user = User(email="member@example.com", password_hash="hashed", display_name="Member")
    db.add(user)
    db.commit()
    app.dependency_overrides[get_optional_current_user] = lambda: user
    try:
        signed_in = client.post(
            "/api/v1/orders",
            json={
                **_base_customer_payload(),
                "items": [{"product_id": str(dress.id), "quantity": 1, "size": "M"}],
                "payment_method": "cod",
                "promo_code": "SEIICHI69",
                "idempotency_key": "combo-signed-in",
            },
        )
        assert signed_in.status_code == 201
        order_num = signed_in.json()["order"]["order_number"]
        assert Decimal(signed_in.json()["order"]["total_inr"]) == Decimal("908.00")
        owner_view = client.get(f"/api/v1/orders/{order_num}")
        assert owner_view.status_code == 200
    finally:
        app.dependency_overrides.pop(get_optional_current_user, None)

    # 3. Deliberately invalid orders return clear client errors without creating orders
    bad_pin = client.post(
        "/api/v1/orders",
        json={
            **_base_customer_payload(),
            "postal_code": "000001",
            "items": [{"product_id": str(p1.id), "quantity": 1, "size": None}],
            "payment_method": "cod",
        },
    )
    assert bad_pin.status_code == 422

    too_many = client.post(
        "/api/v1/orders",
        json={
            **_base_customer_payload(),
            "items": [{"product_id": str(p2.id), "quantity": 20, "size": "M"}],
            "payment_method": "cod",
        },
    )
    assert too_many.status_code == 409
    assert "Only 5 left in stock" in too_many.json()["detail"]

    # 4. Simulated DB error returns structured JSON + CORS header instead of raw 500 text
    def _boom(*_args, **_kwargs):
        from sqlalchemy.exc import OperationalError

        raise OperationalError("SELECT 1", {}, Exception("simulated outage"))

    monkeypatch.setattr("app.modules.orders.service.create_order", _boom)
    outage_client = TestClient(app, raise_server_exceptions=False)
    err_resp = outage_client.post(
        "/api/v1/orders",
        json={
            **_base_customer_payload(),
            "items": [{"product_id": str(p1.id), "quantity": 1, "size": None}],
            "payment_method": "cod",
        },
        headers={"Origin": settings.frontend_url},
    )
    assert err_resp.status_code == 503
    assert err_resp.headers.get("access-control-allow-origin") == settings.frontend_url
    assert "reference_id" in err_resp.json()
    assert "temporarily unavailable" in err_resp.json()["detail"]
