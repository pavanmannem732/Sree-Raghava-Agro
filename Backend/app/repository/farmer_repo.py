from datetime import date, timedelta
import uuid
from sqlalchemy import case, func, or_
from sqlalchemy.orm import Session

from app.models.entities import CreditSale, Dealer, Farmer, FarmerConsent, OtpVerification


def search_farmers(db: Session, term: str = "", dealer_id: str | None = None, limit: int = 500) -> list[dict]:
    if dealer_id:
        did = uuid.UUID(dealer_id)
        outstanding_expr = func.coalesce(
            func.sum(
                case(
                    (
                        (CreditSale.is_reversed.is_(False)) & (CreditSale.dealer_id == did),
                        CreditSale.total_amount - CreditSale.paid_amount - CreditSale.adjusted_amount,
                    ),
                    else_=0,
                )
            ),
            0,
        )
        is_mine_expr = case((Farmer.created_by_dealer_id == did, 0), else_=1)
    else:
        outstanding_expr = func.coalesce(
            func.sum(
                case(
                    (CreditSale.is_reversed.is_(False), CreditSale.total_amount - CreditSale.paid_amount - CreditSale.adjusted_amount),
                    else_=0,
                )
            ),
            0,
        )
        is_mine_expr = None

    query = db.query(Farmer, outstanding_expr.label("total_outstanding")).outerjoin(
        CreditSale, CreditSale.farmer_id == Farmer.id
    )
    if term:
        like = f"%{term}%"
        query = query.filter(
            or_(
                Farmer.mobile.ilike(like),
                Farmer.farmer_code.ilike(like),
                Farmer.full_name.ilike(like),
            )
        )

    query = query.group_by(Farmer.id)
    if is_mine_expr is not None:
        query = query.order_by(is_mine_expr.asc(), Farmer.full_name.asc())
    else:
        query = query.order_by(Farmer.full_name.asc())

    query = query.limit(limit)

    return [
        {
            "id": str(f.id),
            "farmer_code": f.farmer_code,
            "full_name": f.full_name,
            "mobile": f.mobile,
            "village": f.village,
            "mandal": f.mandal,
            "district": f.district,
            "father_or_spouse_name": f.father_or_spouse_name,
            "land_acres": f.land_acres,
            "primary_crops": f.primary_crops,
            "credit_limit": f.credit_limit,
            "consent_obtained": f.consent_obtained,
            "is_registered_by_me": (str(f.created_by_dealer_id) == dealer_id) if dealer_id else False,
            "total_outstanding": float(outstanding or 0),
        }
        for f, outstanding in query.all()
    ]


def get_farmer_by_id(db: Session, farmer_id: str) -> Farmer | None:
    return db.query(Farmer).filter(Farmer.id == uuid.UUID(farmer_id)).first()


def get_farmer_by_mobile(db: Session, mobile: str, exclude_id: str | None = None) -> Farmer | None:
    query = db.query(Farmer).filter(Farmer.mobile == mobile)
    if exclude_id:
        query = query.filter(Farmer.id != uuid.UUID(exclude_id))
    return query.first()


def create_farmer(db: Session, **fields) -> Farmer:
    farmer = Farmer(**fields)
    db.add(farmer)
    db.flush()
    return farmer


def create_farmer_consent(db: Session, **fields) -> FarmerConsent:
    consent = FarmerConsent(**fields)
    db.add(consent)
    db.flush()
    return consent


def create_otp_verification(db: Session, **fields) -> OtpVerification:
    otp_row = OtpVerification(**fields)
    db.add(otp_row)
    db.flush()
    return otp_row


def get_latest_active_otp(
    db: Session,
    *,
    purpose: str,
    target_id: str,
    mobile: str,
) -> OtpVerification | None:
    return (
        db.query(OtpVerification)
        .filter(
            OtpVerification.purpose == purpose,
            OtpVerification.target_id == uuid.UUID(target_id),
            OtpVerification.mobile == mobile,
            OtpVerification.verified_at.is_(None),
        )
        .order_by(OtpVerification.created_at.desc())
        .first()
    )


def get_farmer_credit_snapshot(db: Session, farmer_id: str) -> dict:
    fid = uuid.UUID(farmer_id)
    today = date.today()
    remaining = CreditSale.total_amount - CreditSale.paid_amount - CreditSale.adjusted_amount

    row = (
        db.query(
            func.coalesce(func.sum(CreditSale.total_amount), 0).label("total_credit"),
            func.coalesce(func.sum(CreditSale.paid_amount), 0).label("total_paid"),
            func.coalesce(func.sum(CreditSale.adjusted_amount), 0).label("total_adjusted"),
            func.coalesce(func.sum(remaining), 0).label("total_outstanding"),
            func.coalesce(
                func.sum(case(( (CreditSale.due_date < today) & (remaining > 0), remaining ), else_=0)),
                0,
            ).label("overdue_amount"),
            func.count(func.distinct(CreditSale.dealer_id)).filter(remaining > 0).label("active_dealer_count"),
        )
        .filter(CreditSale.farmer_id == fid, CreditSale.is_reversed.is_(False))
        .first()
    )
    return {
        "total_credit": float(row.total_credit or 0),
        "total_paid": float(row.total_paid or 0),
        "total_adjusted": float(row.total_adjusted or 0),
        "total_outstanding": float(row.total_outstanding or 0),
        "overdue_amount": float(row.overdue_amount or 0),
        "active_dealer_count": int(row.active_dealer_count or 0),
    }


def get_farmer_dealer_summary(db: Session, farmer_id: str) -> list[dict]:
    fid = uuid.UUID(farmer_id)
    today = date.today()
    soon = today + timedelta(days=7)
    remaining = CreditSale.total_amount - CreditSale.paid_amount - CreditSale.adjusted_amount

    rows = (
        db.query(
            Dealer.id.label("dealer_id"),
            Dealer.business_name.label("dealer_name"),
            func.coalesce(func.sum(CreditSale.total_amount), 0).label("credit"),
            func.coalesce(func.sum(CreditSale.paid_amount), 0).label("paid"),
            func.coalesce(func.sum(CreditSale.adjusted_amount), 0).label("adjusted"),
            func.coalesce(func.sum(remaining), 0).label("outstanding"),
            func.bool_or((CreditSale.due_date < today) & (remaining > 0)).label("has_overdue"),
            func.bool_or((CreditSale.due_date >= today) & (CreditSale.due_date <= soon) & (remaining > 0)).label("due_soon"),
        )
        .join(Dealer, CreditSale.dealer_id == Dealer.id)
        .filter(CreditSale.farmer_id == fid, CreditSale.is_reversed.is_(False))
        .group_by(Dealer.id, Dealer.business_name)
        .order_by(func.sum(remaining).desc())
        .all()
    )
    return [
        {
            "dealer_id": str(r.dealer_id),
            "dealer_name": r.dealer_name,
            "credit": float(r.credit or 0),
            "paid": float(r.paid or 0),
            "adjusted": float(r.adjusted or 0),
            "outstanding": float(r.outstanding or 0),
            "has_overdue": bool(r.has_overdue),
            "due_soon": bool(r.due_soon),
        }
        for r in rows
    ]
