from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import get_current_user
from app.schemas.auth import (
    ChangePinRequest,
    LoginRequest,
    OtpRequest,
    OtpVerifyRequest,
    ProfileUpdateRequest,
)
from app.services import auth_service

router = APIRouter(prefix="/api/v1/auth", tags=["Authentication"])


@router.post("/login")
def login_with_pin(payload: LoginRequest, db: Session = Depends(get_db)):
    return auth_service.login_with_pin(db, payload)


@router.post("/otp/request")
def request_otp(payload: OtpRequest, db: Session = Depends(get_db)):
    return auth_service.request_otp(db, payload)


@router.post("/otp/verify")
def verify_otp(payload: OtpVerifyRequest, db: Session = Depends(get_db)):
    return auth_service.verify_otp(db, payload)


@router.get("/me")
def get_me(current_user: dict = Depends(get_current_user)):
    return current_user


@router.patch("/me")
def update_me(
    payload: ProfileUpdateRequest,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return auth_service.update_profile(db, current_user, payload)


@router.post("/change-pin")
def change_pin(
    payload: ChangePinRequest,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return auth_service.change_pin(db, current_user, payload)
