import uuid
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.models.entities import (
    Alert,
    CreditAdjustment,
    CreditSale,
    CreditSaleItem,
    Dealer,
    Farmer,
    Payment,
)


def list_credit_sales(
    db: Session,
    *,
    dealer_id: str | None = None,
    farmer_id: str | None = None,
    status: str | None = None,
    limit: int = 50,
) -> list[dict]:
    query = (
        db.query(
            CreditSale,
            Farmer.farmer_code,
            Farmer.full_name.label("farmer_name"),
            Farmer.mobile.label("farmer_mobile"),
            Dealer.business_name.label("dealer_name"),
        )
        .join(Farmer, CreditSale.farmer_id == Farmer.id)
        .join(Dealer, CreditSale.dealer_id == Dealer.id)
        .filter(CreditSale.is_reversed.is_(False))
    )
    if dealer_id:
        query = query.filter(CreditSale.dealer_id == uuid.UUID(dealer_id))
    if farmer_id:
        query = query.filter(CreditSale.farmer_id == uuid.UUID(farmer_id))
    if status:
        query = query.filter(CreditSale.payment_status == status)

    rows = query.order_by(CreditSale.sale_date.desc(), CreditSale.created_at.desc()).limit(limit).all()
    return [
        {
            "id": str(cs.id),
            "transaction_code": cs.transaction_code,
            "farmer_id": str(cs.farmer_id),
            "dealer_id": str(cs.dealer_id),
            "invoice_number": cs.invoice_number,
            "sale_date": cs.sale_date,
            "due_date": cs.due_date,
            "total_amount": float(cs.total_amount),
            "paid_amount": float(cs.paid_amount),
            "adjusted_amount": float(cs.adjusted_amount),
            "payment_status": cs.payment_status,
            "notes": cs.notes,
            "farmer_code": farmer_code,
            "farmer_name": farmer_name,
            "farmer_mobile": farmer_mobile,
            "dealer_name": dealer_name,
        }
        for cs, farmer_code, farmer_name, farmer_mobile, dealer_name in rows
    ]


def get_credit_sale_by_id(db: Session, sale_id: str) -> CreditSale | None:
    return db.query(CreditSale).filter(CreditSale.id == uuid.UUID(sale_id)).first()


def create_credit_sale(db: Session, sale_data: dict, items_data: list[dict]) -> CreditSale:
    sale = CreditSale(**sale_data)
    db.add(sale)
    db.flush()
    for item in items_data:
        db.add(CreditSaleItem(credit_sale_id=sale.id, **item))
    db.flush()
    return sale


def get_farmer_exposure(db: Session, farmer_id: str) -> tuple[float, int]:
    fid = uuid.UUID(farmer_id)
    remaining = CreditSale.total_amount - CreditSale.paid_amount - CreditSale.adjusted_amount
    row = (
        db.query(
            func.coalesce(func.sum(remaining), 0).label("total_outstanding"),
            func.count(func.distinct(CreditSale.dealer_id)).filter(remaining > 0).label("dealer_count"),
        )
        .filter(CreditSale.farmer_id == fid, CreditSale.is_reversed.is_(False))
        .first()
    )
    return float(row.total_outstanding or 0), int(row.dealer_count or 0)


def create_alert(db: Session, **fields) -> Alert:
    alert = Alert(**fields)
    db.add(alert)
    db.flush()
    return alert


def list_payments(
    db: Session,
    *,
    dealer_id: str | None = None,
    farmer_id: str | None = None,
    credit_sale_id: str | None = None,
    limit: int = 50,
) -> list[dict]:
    query = (
        db.query(
            Payment,
            CreditSale.transaction_code,
            CreditSale.invoice_number,
            Farmer.farmer_code,
            Farmer.full_name.label("farmer_name"),
        )
        .join(CreditSale, Payment.credit_sale_id == CreditSale.id)
        .join(Farmer, Payment.farmer_id == Farmer.id)
        .filter(Payment.is_reversed.is_(False))
    )
    if dealer_id:
        query = query.filter(Payment.dealer_id == uuid.UUID(dealer_id))
    if farmer_id:
        query = query.filter(Payment.farmer_id == uuid.UUID(farmer_id))
    if credit_sale_id:
        query = query.filter(Payment.credit_sale_id == uuid.UUID(credit_sale_id))

    rows = query.order_by(Payment.payment_date.desc(), Payment.created_at.desc()).limit(limit).all()
    return [
        {
            "id": str(p.id),
            "payment_code": p.payment_code,
            "credit_sale_id": str(p.credit_sale_id),
            "farmer_id": str(p.farmer_id),
            "dealer_id": str(p.dealer_id),
            "amount": float(p.amount),
            "payment_date": p.payment_date,
            "payment_method": p.payment_method,
            "reference_number": p.reference_number,
            "notes": p.notes,
            "transaction_code": tx_code,
            "invoice_number": inv_no,
            "farmer_code": farmer_code,
            "farmer_name": farmer_name,
        }
        for p, tx_code, inv_no, farmer_code, farmer_name in rows
    ]


def create_payment(db: Session, **fields) -> Payment:
    payment = Payment(**fields)
    db.add(payment)
    db.flush()
    return payment


def create_adjustment(db: Session, **fields) -> CreditAdjustment:
    adj = CreditAdjustment(**fields)
    db.add(adj)
    db.flush()
    return adj


def list_alerts(db: Session, dealer_id: str | None = None, unread_only: bool = False) -> list[dict]:
    query = (
        db.query(
            Alert,
            Farmer.farmer_code,
            Farmer.full_name.label("farmer_name"),
            Dealer.business_name.label("dealer_name"),
        )
        .outerjoin(Farmer, Alert.farmer_id == Farmer.id)
        .outerjoin(Dealer, Alert.dealer_id == Dealer.id)
    )
    if dealer_id:
        query = query.filter(Alert.dealer_id == uuid.UUID(dealer_id))
    if unread_only:
        query = query.filter(Alert.is_read.is_(False))

    rows = query.order_by(Alert.created_at.desc()).limit(50).all()
    return [
        {
            "id": str(a.id),
            "farmer_id": str(a.farmer_id) if a.farmer_id else None,
            "alert_type": a.alert_type,
            "severity": a.severity,
            "message": a.message,
            "is_read": a.is_read,
            "created_at": a.created_at,
            "farmer_code": farmer_code,
            "farmer_name": farmer_name,
            "dealer_name": dealer_name,
        }
        for a, farmer_code, farmer_name, dealer_name in rows
    ]


def get_alert_by_id(db: Session, alert_id: str) -> Alert | None:
    return db.query(Alert).filter(Alert.id == uuid.UUID(alert_id)).first()
