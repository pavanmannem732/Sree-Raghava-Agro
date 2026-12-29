from datetime import date
from decimal import Decimal
import uuid
from sqlalchemy.orm import Session

from app.core.exceptions import AppError
from app.repository import audit_repo, farmer_repo, ledger_repo
from app.schemas.ledger import CreditAdjustmentCreate, CreditSaleCreate, PaymentCreate


def compute_sale_status(
    total_amount: Decimal,
    paid_amount: Decimal,
    adjusted_amount: Decimal,
    due_date: date,
    today: date | None = None,
) -> str:
    ref_date = today or date.today()
    remaining = Decimal(total_amount) - Decimal(paid_amount) - Decimal(adjusted_amount)
    if remaining <= Decimal("0.01"):
        return "paid"
    if due_date < ref_date:
        return "overdue"
    if Decimal(paid_amount) > 0:
        return "part_paid"
    return "unpaid"


def _serialize_sale(s) -> dict:
    return {
        "id": str(s.id),
        "transaction_code": s.transaction_code,
        "farmer_id": str(s.farmer_id),
        "dealer_id": str(s.dealer_id),
        "invoice_number": s.invoice_number,
        "sale_date": s.sale_date,
        "due_date": s.due_date,
        "total_amount": float(s.total_amount),
        "paid_amount": float(s.paid_amount),
        "adjusted_amount": float(s.adjusted_amount),
        "payment_status": s.payment_status,
        "notes": s.notes,
    }


def list_credit_sales(
    db: Session,
    current_user: dict,
    *,
    farmer_id: str | None = None,
    status: str | None = None,
    limit: int = 50,
) -> list[dict]:
    dealer_filter = None if current_user["role"] == "company_admin" else current_user["dealer_id"]
    return ledger_repo.list_credit_sales(
        db, dealer_id=dealer_filter, farmer_id=farmer_id, status=status, limit=limit
    )


def create_credit_sale(db: Session, current_user: dict, payload: CreditSaleCreate) -> dict:
    dealer_id = current_user["dealer_id"]
    if not dealer_id:
        raise AppError("Dealer association required", status_code=400)

    farmer = farmer_repo.get_farmer_by_id(db, payload.farmer_id)
    if not farmer:
        raise AppError("Farmer not found", status_code=404)

    total_amount = sum(item.quantity * item.unit_price for item in payload.items)
    if total_amount <= 0:
        raise AppError("Total credit sale amount must be positive", status_code=400)

    initial_status = "overdue" if payload.due_date < date.today() else "unpaid"
    sale_data = {
        "farmer_id": farmer.id,
        "dealer_id": uuid.UUID(dealer_id),
        "created_by_user_id": uuid.UUID(current_user["id"]),
        "invoice_number": payload.invoice_number.strip(),
        "sale_date": payload.sale_date,
        "due_date": payload.due_date,
        "total_amount": total_amount,
        "payment_status": initial_status,
        "notes": payload.notes,
    }
    items_data = [
        {
            "product_id": uuid.UUID(item.product_id) if item.product_id else None,
            "product_name": item.product_name.strip(),
            "quantity": item.quantity,
            "unit_price": item.unit_price,
            "line_total": item.quantity * item.unit_price,
        }
        for item in payload.items
    ]
    sale = ledger_repo.create_credit_sale(db, sale_data, items_data)

    # Early-warning risk checks
    total_outstanding, dealer_count = ledger_repo.get_farmer_exposure(db, payload.farmer_id)
    if dealer_count >= 2:
        ledger_repo.create_alert(
            db,
            dealer_id=uuid.UUID(dealer_id),
            farmer_id=farmer.id,
            alert_type="multi_dealer_exposure",
            severity="warning",
            message=f"{farmer.full_name} now has active credit balances across {dealer_count} dealers.",
        )

    if farmer.credit_limit and Decimal(str(total_outstanding)) > Decimal(farmer.credit_limit):
        ledger_repo.create_alert(
            db,
            dealer_id=uuid.UUID(dealer_id),
            farmer_id=farmer.id,
            alert_type="credit_limit_exceeded",
            severity="critical",
            message=f"{farmer.full_name} exceeded credit limit of ₹{farmer.credit_limit} (Outstanding: ₹{total_outstanding}).",
        )

    audit_repo.create_audit_log(
        db,
        actor_user_id=current_user["id"],
        actor_role=current_user["role"],
        entity_type="credit_sale",
        entity_id=sale.id,
        action="create_credit_sale",
        details={
            "transaction_code": sale.transaction_code,
            "farmer_id": payload.farmer_id,
            "total_amount": str(total_amount),
        },
    )
    db.commit()
    db.refresh(sale)
    return _serialize_sale(sale)


def list_payments(
    db: Session,
    current_user: dict,
    *,
    farmer_id: str | None = None,
    credit_sale_id: str | None = None,
    limit: int = 50,
) -> list[dict]:
    dealer_filter = None if current_user["role"] == "company_admin" else current_user["dealer_id"]
    return ledger_repo.list_payments(
        db, dealer_id=dealer_filter, farmer_id=farmer_id, credit_sale_id=credit_sale_id, limit=limit
    )


def record_payment(db: Session, current_user: dict, payload: PaymentCreate) -> dict:
    dealer_id = current_user["dealer_id"]
    sale = ledger_repo.get_credit_sale_by_id(db, payload.credit_sale_id)
    if not sale or sale.is_reversed:
        raise AppError("Credit sale not found", status_code=404)
    if str(sale.dealer_id) != str(dealer_id):
        raise AppError("Cannot record payment for another dealer's bill", status_code=403)

    remaining = Decimal(sale.total_amount) - Decimal(sale.paid_amount) - Decimal(sale.adjusted_amount)
    if payload.amount > remaining + Decimal("0.01"):
        raise AppError(
            f"Payment amount (₹{payload.amount}) exceeds remaining balance (₹{remaining})",
            status_code=400,
        )

    payment = ledger_repo.create_payment(
        db,
        credit_sale_id=sale.id,
        farmer_id=sale.farmer_id,
        dealer_id=uuid.UUID(dealer_id),
        recorded_by_user_id=uuid.UUID(current_user["id"]),
        amount=payload.amount,
        payment_date=payload.payment_date,
        payment_method=payload.payment_method,
        reference_number=payload.reference_number,
        notes=payload.notes,
    )

    sale.paid_amount = Decimal(sale.paid_amount) + payload.amount
    sale.payment_status = compute_sale_status(
        sale.total_amount, sale.paid_amount, sale.adjusted_amount, sale.due_date
    )

    audit_repo.create_audit_log(
        db,
        actor_user_id=current_user["id"],
        actor_role=current_user["role"],
        entity_type="payment",
        entity_id=payment.id,
        action="record_payment",
        details={
            "payment_code": payment.payment_code,
            "credit_sale_id": str(sale.id),
            "amount": str(payload.amount),
            "method": payload.payment_method,
        },
    )
    db.commit()
    db.refresh(payment)
    db.refresh(sale)
    return {
        "payment": {
            "id": str(payment.id),
            "payment_code": payment.payment_code,
            "amount": float(payment.amount),
            "payment_date": payment.payment_date,
            "payment_method": payment.payment_method,
        },
        "sale": _serialize_sale(sale),
    }


def create_adjustment(db: Session, current_user: dict, payload: CreditAdjustmentCreate) -> dict:
    sale = ledger_repo.get_credit_sale_by_id(db, payload.credit_sale_id)
    if not sale or sale.is_reversed:
        raise AppError("Credit sale not found", status_code=404)
    if current_user["role"] == "dealer_owner" and str(sale.dealer_id) != str(current_user["dealer_id"]):
        raise AppError("Cannot adjust another dealer's bill", status_code=403)

    remaining = Decimal(sale.total_amount) - Decimal(sale.paid_amount) - Decimal(sale.adjusted_amount)
    if payload.amount > remaining + Decimal("0.01"):
        raise AppError(f"Adjustment exceeds remaining balance (₹{remaining})", status_code=400)

    adj = ledger_repo.create_adjustment(
        db,
        credit_sale_id=sale.id,
        farmer_id=sale.farmer_id,
        dealer_id=sale.dealer_id,
        created_by_user_id=uuid.UUID(current_user["id"]),
        adjustment_type=payload.adjustment_type,
        amount=payload.amount,
        reason=payload.reason.strip(),
        status="approved",
    )
    sale.adjusted_amount = Decimal(sale.adjusted_amount) + payload.amount
    sale.payment_status = compute_sale_status(
        sale.total_amount, sale.paid_amount, sale.adjusted_amount, sale.due_date
    )

    audit_repo.create_audit_log(
        db,
        actor_user_id=current_user["id"],
        actor_role=current_user["role"],
        entity_type="credit_adjustment",
        entity_id=adj.id,
        action=f"adjustment_{payload.adjustment_type}",
        details={"amount": str(payload.amount), "reason": payload.reason},
    )
    db.commit()
    db.refresh(adj)
    db.refresh(sale)
    return {
        "adjustment": {"id": str(adj.id), "type": adj.adjustment_type, "amount": float(adj.amount)},
        "sale": _serialize_sale(sale),
    }


def list_alerts(db: Session, current_user: dict, unread_only: bool = False) -> list[dict]:
    dealer_filter = None if current_user["role"] == "company_admin" else current_user["dealer_id"]
    return ledger_repo.list_alerts(db, dealer_id=dealer_filter, unread_only=unread_only)


def mark_alert_read(db: Session, alert_id: str) -> dict:
    alert = ledger_repo.get_alert_by_id(db, alert_id)
    if not alert:
        raise AppError("Alert not found", status_code=404)
    alert.is_read = True
    db.commit()
    return {"id": str(alert.id), "is_read": True}
