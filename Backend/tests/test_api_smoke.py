from datetime import date
from decimal import Decimal
from fastapi.testclient import TestClient

from app.core.security import create_access_token, hash_pin, verify_pin
from app.main import app
from app.services.ledger_service import compute_sale_status


def test_health_endpoint():
    client = TestClient(app)
    res = client.get("/health")
    assert res.status_code == 200
    assert res.json()["status"] == "ok"


def test_pin_hashing_and_jwt():
    hashed = hash_pin("1234")
    assert verify_pin("1234", hashed)
    assert not verify_pin("9999", hashed)
    token = create_access_token({"sub": "user-123", "role": "dealer_owner"})
    assert isinstance(token, str) and len(token) > 20


def test_sale_status_calculation():
    today = date(2026, 12, 29)
    assert compute_sale_status(Decimal("1000"), Decimal("1000"), Decimal("0"), date(2026, 12, 1), today) == "paid"
    assert compute_sale_status(Decimal("1000"), Decimal("200"), Decimal("0"), date(2026, 12, 1), today) == "overdue"
    assert compute_sale_status(Decimal("1000"), Decimal("200"), Decimal("0"), date(2027, 1, 15), today) == "part_paid"
    assert compute_sale_status(Decimal("1000"), Decimal("0"), Decimal("0"), date(2027, 1, 15), today) == "unpaid"
