from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import get_current_user, require_roles
from app.schemas.admin import (
    DealerCreate,
    DealerStatusUpdate,
    ProductCreate,
    ProductUpdate,
    UserCreate,
)
from app.services import admin_service

router = APIRouter(prefix="/api/v1/admin", tags=["Company Admin & Master Data"])


@router.get("/dealers")
def list_dealers(
    status: str | None = Query(default=None),
    _: dict = Depends(require_roles("company_admin")),
    db: Session = Depends(get_db),
):
    return admin_service.list_dealers(db, status=status)


@router.post("/dealers", status_code=201)
def create_dealer(
    payload: DealerCreate,
    current_user: dict = Depends(require_roles("company_admin")),
    db: Session = Depends(get_db),
):
    return admin_service.create_dealer(db, current_user, payload)


@router.patch("/dealers/{dealer_id}/status")
def update_dealer_status(
    dealer_id: str,
    payload: DealerStatusUpdate,
    current_user: dict = Depends(require_roles("company_admin")),
    db: Session = Depends(get_db),
):
    return admin_service.update_dealer_status(db, current_user, dealer_id, payload)


@router.get("/users")
def list_users(
    current_user: dict = Depends(require_roles("company_admin", "dealer_owner")),
    db: Session = Depends(get_db),
):
    return admin_service.list_users(db, current_user)


@router.post("/users", status_code=201)
def create_user(
    payload: UserCreate,
    current_user: dict = Depends(require_roles("company_admin", "dealer_owner")),
    db: Session = Depends(get_db),
):
    return admin_service.create_user(db, current_user, payload)


@router.get("/products")
def list_products(
    active_only: bool = Query(default=False),
    _: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return admin_service.list_products(db, active_only=active_only)


@router.post("/products", status_code=201)
def create_product(
    payload: ProductCreate,
    current_user: dict = Depends(require_roles("company_admin")),
    db: Session = Depends(get_db),
):
    return admin_service.create_product(db, current_user, payload)


@router.patch("/products/{product_id}")
def update_product(
    product_id: str,
    payload: ProductUpdate,
    current_user: dict = Depends(require_roles("company_admin")),
    db: Session = Depends(get_db),
):
    return admin_service.update_product(db, current_user, product_id, payload)


@router.get("/audit-logs")
def list_audit_logs(
    limit: int = Query(default=100, le=500),
    _: dict = Depends(require_roles("company_admin")),
    db: Session = Depends(get_db),
):
    return admin_service.list_audit_logs(db, limit=limit)
