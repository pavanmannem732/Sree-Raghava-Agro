from datetime import date
import uuid
from sqlalchemy import case, func
from sqlalchemy.orm import Session

from app.models.entities import CreditSale, CreditSaleItem, Dealer, Farmer, Payment


def get_dashboard_kpis(db: Session, dealer_id: str | None = None) -> dict:
    today = date.today()
    remaining = CreditSale.total_amount - CreditSale.paid_amount - CreditSale.adjusted_amount
    query = db.query(
        func.coalesce(func.sum(CreditSale.total_amount), 0).label("total_credit"),
        func.coalesce(func.sum(CreditSale.paid_amount), 0).label("total_paid"),
        func.coalesce(func.sum(remaining), 0).label("total_outstanding"),
        func.coalesce(
            func.sum(case(((CreditSale.due_date < today) & (remaining > 0), remaining), else_=0)),
            0,
        ).label("overdue_amount"),
        func.count(func.distinct(CreditSale.farmer_id)).label("active_farmers"),
        func.count(CreditSale.id).filter((CreditSale.due_date < today) & (remaining > 0)).label("overdue_bills"),
    ).filter(CreditSale.is_reversed.is_(False))

    if dealer_id:
        query = query.filter(CreditSale.dealer_id == uuid.UUID(dealer_id))

    row = query.first()
    return {
        "total_credit": float(row.total_credit or 0),
        "total_paid": float(row.total_paid or 0),
        "total_outstanding": float(row.total_outstanding or 0),
        "overdue_amount": float(row.overdue_amount or 0),
        "active_farmers": int(row.active_farmers or 0),
        "overdue_bills": int(row.overdue_bills or 0),
    }


def get_dealer_counts(db: Session) -> dict:
    row = db.query(
        func.count(Dealer.id).label("total_dealers"),
        func.count(Dealer.id).filter(Dealer.status == "pending").label("pending_dealers"),
    ).first()
    return {
        "total_dealers": int(row.total_dealers or 0),
        "pending_dealers": int(row.pending_dealers or 0),
    }


def dealer_wise_report(db: Session) -> list[dict]:
    today = date.today()
    remaining = CreditSale.total_amount - CreditSale.paid_amount - CreditSale.adjusted_amount
    rows = (
        db.query(
            Dealer.dealer_code,
            Dealer.business_name,
            Dealer.district,
            Dealer.status,
            func.coalesce(func.sum(CreditSale.total_amount), 0).label("total_credit"),
            func.coalesce(func.sum(CreditSale.paid_amount), 0).label("total_paid"),
            func.coalesce(func.sum(remaining), 0).label("total_outstanding"),
            func.coalesce(
                func.sum(case(((CreditSale.due_date < today) & (remaining > 0), remaining), else_=0)),
                0,
            ).label("overdue_amount"),
        )
        .outerjoin(CreditSale, (CreditSale.dealer_id == Dealer.id) & (CreditSale.is_reversed.is_(False)))
        .group_by(Dealer.id)
        .order_by(func.coalesce(func.sum(remaining), 0).desc())
        .all()
    )
    return [
        {
            "dealer_code": r.dealer_code,
            "business_name": r.business_name,
            "district": r.district,
            "status": r.status,
            "total_credit": float(r.total_credit or 0),
            "total_paid": float(r.total_paid or 0),
            "total_outstanding": float(r.total_outstanding or 0),
            "overdue_amount": float(r.overdue_amount or 0),
        }
        for r in rows
    ]


def farmer_wise_report(db: Session, dealer_id: str | None = None) -> list[dict]:
    remaining = CreditSale.total_amount - CreditSale.paid_amount - CreditSale.adjusted_amount
    query = (
        db.query(
            Farmer.farmer_code,
            Farmer.full_name,
            Farmer.mobile,
            Farmer.village,
            Farmer.mandal,
            func.coalesce(func.sum(CreditSale.total_amount), 0).label("total_credit"),
            func.coalesce(func.sum(CreditSale.paid_amount), 0).label("total_paid"),
            func.coalesce(func.sum(remaining), 0).label("total_outstanding"),
            func.count(func.distinct(CreditSale.dealer_id)).label("dealer_count"),
        )
        .join(CreditSale, (CreditSale.farmer_id == Farmer.id) & (CreditSale.is_reversed.is_(False)))
    )
    if dealer_id:
        query = query.filter(CreditSale.dealer_id == uuid.UUID(dealer_id))

    rows = (
        query.group_by(Farmer.id)
        .order_by(func.coalesce(func.sum(remaining), 0).desc())
        .limit(100)
        .all()
    )
    return [
        {
            "farmer_code": r.farmer_code,
            "full_name": r.full_name,
            "mobile": r.mobile,
            "village": r.village,
            "mandal": r.mandal,
            "total_credit": float(r.total_credit or 0),
            "total_paid": float(r.total_paid or 0),
            "total_outstanding": float(r.total_outstanding or 0),
            "dealer_count": int(r.dealer_count or 0),
        }
        for r in rows
    ]


def overdue_report(db: Session, dealer_id: str | None = None) -> list[dict]:
    today = date.today()
    remaining = CreditSale.total_amount - CreditSale.paid_amount - CreditSale.adjusted_amount
    query = (
        db.query(
            CreditSale.transaction_code,
            CreditSale.invoice_number,
            CreditSale.sale_date,
            CreditSale.due_date,
            remaining.label("outstanding_amount"),
            Farmer.farmer_code,
            Farmer.full_name.label("farmer_name"),
            Farmer.mobile.label("farmer_mobile"),
            Dealer.business_name.label("dealer_name"),
        )
        .join(Farmer, CreditSale.farmer_id == Farmer.id)
        .join(Dealer, CreditSale.dealer_id == Dealer.id)
        .filter(
            CreditSale.is_reversed.is_(False),
            CreditSale.due_date < today,
            remaining > 0,
        )
    )
    if dealer_id:
        query = query.filter(CreditSale.dealer_id == uuid.UUID(dealer_id))

    rows = query.order_by(CreditSale.due_date.asc()).limit(100).all()
    return [
        {
            "transaction_code": r.transaction_code,
            "invoice_number": r.invoice_number,
            "sale_date": str(r.sale_date),
            "due_date": str(r.due_date),
            "outstanding_amount": float(r.outstanding_amount or 0),
            "farmer_code": r.farmer_code,
            "farmer_name": r.farmer_name,
            "farmer_mobile": r.farmer_mobile,
            "dealer_name": r.dealer_name,
        }
        for r in rows
    ]


def collections_report(db: Session, period: str = "daily", dealer_id: str | None = None) -> list[dict]:
    trunc_unit = "day" if period == "daily" else "month"
    period_col = func.date_trunc(trunc_unit, Payment.payment_date).label("period_date")
    query = db.query(
        period_col,
        func.count(Payment.id).label("payment_count"),
        func.coalesce(func.sum(Payment.amount), 0).label("total_collected"),
    ).filter(Payment.is_reversed.is_(False))

    if dealer_id:
        query = query.filter(Payment.dealer_id == uuid.UUID(dealer_id))

    rows = query.group_by(period_col).order_by(period_col.desc()).limit(30).all()
    return [
        {
            "period_date": str(r.period_date.date()) if hasattr(r.period_date, "date") else str(r.period_date),
            "payment_count": int(r.payment_count or 0),
            "total_collected": float(r.total_collected or 0),
        }
        for r in rows
    ]


def product_wise_report(db: Session, dealer_id: str | None = None) -> list[dict]:
    query = (
        db.query(
            CreditSaleItem.product_name,
            func.coalesce(func.sum(CreditSaleItem.quantity), 0).label("total_quantity"),
            func.coalesce(func.sum(CreditSaleItem.line_total), 0).label("total_sales_value"),
            func.count(func.distinct(CreditSale.id)).label("bill_count"),
        )
        .join(CreditSale, CreditSaleItem.credit_sale_id == CreditSale.id)
        .filter(CreditSale.is_reversed.is_(False))
    )
    if dealer_id:
        query = query.filter(CreditSale.dealer_id == uuid.UUID(dealer_id))

    rows = query.group_by(CreditSaleItem.product_name).order_by(func.sum(CreditSaleItem.line_total).desc()).all()
    return [
        {
            "product_name": r.product_name,
            "total_quantity": float(r.total_quantity or 0),
            "total_sales_value": float(r.total_sales_value or 0),
            "bill_count": int(r.bill_count or 0),
        }
        for r in rows
    ]
