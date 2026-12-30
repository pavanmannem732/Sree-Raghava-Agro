from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.exceptions import AppError
from app.core.security import create_access_token, hash_pin, verify_pin
from app.repository import admin_repo, audit_repo
from app.schemas.auth import (
    ChangePinRequest,
    LoginRequest,
    OtpRequest,
    OtpVerifyRequest,
    ProfileUpdateRequest,
)


def _serialize_user_payload(user, dealer) -> dict:
    return {
        "id": str(user.id),
        "full_name": user.full_name,
        "mobile": user.mobile,
        "role": user.role,
        "dealer_id": str(user.dealer_id) if user.dealer_id else None,
        "dealer_name": dealer.business_name if dealer else None,
    }


def _validate_active_dealer_user(user, dealer) -> None:
    if not user.is_active:
        raise AppError("User account is inactive", status_code=403)
    if user.role in ("dealer_owner", "dealer_staff") and (not dealer or dealer.status != "approved"):
        raise AppError("Dealer account is pending approval or suspended", status_code=403)


def login_with_pin(db: Session, payload: LoginRequest) -> dict:
    row = admin_repo.get_user_with_dealer_by_mobile(db, payload.mobile.strip())
    if not row:
        raise AppError("Invalid mobile number or PIN", status_code=401)
    user, dealer = row
    if not verify_pin(payload.pin, user.pin_hash):
        raise AppError("Invalid mobile number or PIN", status_code=401)
    _validate_active_dealer_user(user, dealer)

    admin_repo.touch_last_login(db, user)
    audit_repo.create_audit_log(
        db,
        actor_user_id=user.id,
        actor_role=user.role,
        entity_type="user",
        entity_id=user.id,
        action="login_pin",
        details={"mobile": user.mobile},
    )
    db.commit()

    token = create_access_token({"sub": str(user.id), "role": user.role})
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": _serialize_user_payload(user, dealer),
    }


def request_otp(db: Session, payload: OtpRequest) -> dict:
    user = admin_repo.get_user_by_mobile(db, payload.mobile.strip())
    if not user or not user.is_active:
        raise AppError("Mobile number not registered or inactive", status_code=404)
    response = {"message": "OTP sent to registered mobile number"}
    if settings.APP_ENV == "development":
        response["dev_otp"] = "123456"
    return response


def verify_otp(db: Session, payload: OtpVerifyRequest) -> dict:
    if settings.APP_ENV != "development" or payload.otp != "123456":
        raise AppError("Invalid OTP", status_code=401)

    row = admin_repo.get_user_with_dealer_by_mobile(db, payload.mobile.strip())
    if not row:
        raise AppError("User inactive or not found", status_code=401)
    user, dealer = row
    _validate_active_dealer_user(user, dealer)

    admin_repo.touch_last_login(db, user)
    audit_repo.create_audit_log(
        db,
        actor_user_id=user.id,
        actor_role=user.role,
        entity_type="user",
        entity_id=user.id,
        action="login_otp",
        details={"mobile": user.mobile},
    )
    db.commit()

    token = create_access_token({"sub": str(user.id), "role": user.role})
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": _serialize_user_payload(user, dealer),
    }


def change_pin(db: Session, current_user: dict, payload: ChangePinRequest) -> dict:
    user = admin_repo.get_user_by_id(db, current_user["id"])
    if not user or not verify_pin(payload.current_pin, user.pin_hash):
        raise AppError("Current PIN is incorrect", status_code=400)

    user.pin_hash = hash_pin(payload.new_pin)
    audit_repo.create_audit_log(
        db,
        actor_user_id=user.id,
        actor_role=user.role,
        entity_type="user",
        entity_id=user.id,
        action="change_pin",
    )
    db.commit()
    return {"message": "PIN updated successfully"}


def update_profile(db: Session, current_user: dict, payload: ProfileUpdateRequest) -> dict:
    user = admin_repo.get_user_by_id(db, current_user["id"])
    if not user:
        raise AppError("User not found", status_code=404)

    user.full_name = payload.full_name.strip()
    dealer = None
    if user.dealer_id:
        dealer = admin_repo.get_dealer_by_id(db, str(user.dealer_id))
        if dealer and user.role == "dealer_owner":
            if payload.business_name is not None:
                dealer.business_name = payload.business_name.strip()
            dealer.owner_name = user.full_name
            if payload.village is not None:
                dealer.village = payload.village.strip() or None
            if payload.mandal is not None:
                dealer.mandal = payload.mandal.strip() or None
            if payload.district is not None:
                dealer.district = payload.district.strip() or None
            if payload.gst_number is not None:
                dealer.gst_number = payload.gst_number.strip() or None

    audit_repo.create_audit_log(
        db,
        actor_user_id=user.id,
        actor_role=user.role,
        entity_type="user",
        entity_id=user.id,
        action="update_profile",
        details={"full_name": user.full_name, "business_name": dealer.business_name if dealer else None},
    )
    db.commit()
    db.refresh(user)
    if dealer:
        db.refresh(dealer)

    return {
        "id": str(user.id),
        "full_name": user.full_name,
        "mobile": user.mobile,
        "role": user.role,
        "dealer_id": str(user.dealer_id) if user.dealer_id else None,
        "dealer_name": dealer.business_name if dealer else None,
        "dealer_status": dealer.status if dealer else None,
        "village": dealer.village if dealer else None,
        "mandal": dealer.mandal if dealer else None,
        "district": dealer.district if dealer else None,
        "gst_number": dealer.gst_number if dealer else None,
    }
