from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import get_current_user, require_roles
from app.services import report_service

router = APIRouter(prefix="/api/v1/reports", tags=["Reports & Dashboards"])


@router.get("/dashboard")
def get_dashboard_summary(
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return report_service.get_dashboard_summary(db, current_user)


@router.get("/dealer-wise")
def dealer_wise_report(
    _: dict = Depends(require_roles("company_admin")),
    db: Session = Depends(get_db),
):
    return report_service.dealer_wise_report(db)


@router.get("/farmer-wise")
def farmer_wise_report(
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return report_service.farmer_wise_report(db, current_user)


@router.get("/overdue")
def overdue_report(
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return report_service.overdue_report(db, current_user)


@router.get("/collections")
def collections_report(
    period: str = Query(default="daily", pattern="^(daily|monthly)$"),
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return report_service.collections_report(db, current_user, period=period)


@router.get("/product-wise")
def product_wise_report(
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return report_service.product_wise_report(db, current_user)
