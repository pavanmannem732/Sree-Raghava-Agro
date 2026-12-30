from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import get_current_user, require_roles
from app.schemas.farmer import (
    FarmerCreate,
    FarmerMobileOtpRequest,
    FarmerMobileOtpVerify,
    FarmerMobileUpdate,
)
from app.services import farmer_service

router = APIRouter(prefix="/api/v1/farmers", tags=["Farmers"])


@router.get("")
def search_farmers(
    q: str = Query(default="", description="Search by mobile number, Farmer ID, or name"),
    limit: int = Query(default=500, le=500),
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return farmer_service.search_farmers(db, current_user, q=q, limit=limit)


@router.post("", status_code=201)
def create_farmer(
    payload: FarmerCreate,
    current_user: dict = Depends(require_roles("company_admin", "dealer_owner", "dealer_staff")),
    db: Session = Depends(get_db),
):
    return farmer_service.register_farmer(db, current_user, payload)


@router.get("/{farmer_id}")
def get_farmer_profile(
    farmer_id: str,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return farmer_service.get_farmer_profile(db, current_user, farmer_id)


@router.patch("/{farmer_id}/mobile")
def update_farmer_mobile(
    farmer_id: str,
    payload: FarmerMobileUpdate,
    current_user: dict = Depends(require_roles("company_admin", "dealer_owner")),
    db: Session = Depends(get_db),
):
    return farmer_service.update_farmer_mobile(db, current_user, farmer_id, payload)


@router.post("/{farmer_id}/mobile/request-otp")
def request_farmer_mobile_otp(
    farmer_id: str,
    payload: FarmerMobileOtpRequest,
    current_user: dict = Depends(require_roles("company_admin", "dealer_owner", "dealer_staff")),
    db: Session = Depends(get_db),
):
    return farmer_service.request_mobile_update_otp(db, current_user, farmer_id, payload)


@router.post("/{farmer_id}/mobile/verify")
def verify_farmer_mobile_otp(
    farmer_id: str,
    payload: FarmerMobileOtpVerify,
    current_user: dict = Depends(require_roles("company_admin", "dealer_owner", "dealer_staff")),
    db: Session = Depends(get_db),
):
    return farmer_service.verify_and_update_farmer_mobile(db, current_user, farmer_id, payload)
