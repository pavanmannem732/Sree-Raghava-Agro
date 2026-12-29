from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import get_current_user, require_roles
from app.schemas.ledger import CreditAdjustmentCreate, CreditSaleCreate, PaymentCreate
from app.services import ledger_service

router = APIRouter(prefix="/api/v1/ledger", tags=["Credit Ledger & Payments"])


@router.get("/sales")
def list_credit_sales(
    farmer_id: str | None = Query(default=None),
    status: str | None = Query(default=None),
    limit: int = Query(default=50, le=200),
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return ledger_service.list_credit_sales(
        db, current_user, farmer_id=farmer_id, status=status, limit=limit
    )


@router.post("/sales", status_code=201)
def create_credit_sale(
    payload: CreditSaleCreate,
    current_user: dict = Depends(require_roles("dealer_owner", "dealer_staff")),
    db: Session = Depends(get_db),
):
    return ledger_service.create_credit_sale(db, current_user, payload)


@router.get("/payments")
def list_payments(
    farmer_id: str | None = Query(default=None),
    credit_sale_id: str | None = Query(default=None),
    limit: int = Query(default=50, le=200),
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return ledger_service.list_payments(
        db, current_user, farmer_id=farmer_id, credit_sale_id=credit_sale_id, limit=limit
    )


@router.post("/payments", status_code=201)
def record_payment(
    payload: PaymentCreate,
    current_user: dict = Depends(require_roles("dealer_owner", "dealer_staff")),
    db: Session = Depends(get_db),
):
    return ledger_service.record_payment(db, current_user, payload)


@router.post("/adjustments", status_code=201)
def create_adjustment(
    payload: CreditAdjustmentCreate,
    current_user: dict = Depends(require_roles("company_admin", "dealer_owner")),
    db: Session = Depends(get_db),
):
    return ledger_service.create_adjustment(db, current_user, payload)


@router.get("/alerts")
def list_alerts(
    unread_only: bool = Query(default=False),
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return ledger_service.list_alerts(db, current_user, unread_only=unread_only)


@router.patch("/alerts/{alert_id}/read")
def mark_alert_read(
    alert_id: str,
    _: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return ledger_service.mark_alert_read(db, alert_id)
