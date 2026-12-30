from datetime import datetime, timedelta, timezone
import secrets
import uuid
from sqlalchemy.orm import Session

from app.core.exceptions import AppError
from app.core.security import hash_pin, verify_pin
from app.repository import audit_repo, farmer_repo, ledger_repo
from app.schemas.farmer import (
    FarmerCreate,
    FarmerMobileOtpRequest,
    FarmerMobileOtpVerify,
    FarmerMobileUpdate,
)


def _serialize_farmer(f) -> dict:
    return {
        "id": str(f.id),
        "farmer_code": f.farmer_code,
        "full_name": f.full_name,
        "mobile": f.mobile,
        "village": f.village,
        "mandal": f.mandal,
        "district": f.district,
        "father_or_spouse_name": f.father_or_spouse_name,
        "land_acres": float(f.land_acres) if f.land_acres is not None else None,
        "primary_crops": f.primary_crops,
        "credit_limit": float(f.credit_limit or 0),
        "consent_obtained": f.consent_obtained,
        "consent_recorded_at": f.consent_recorded_at,
        "created_at": f.created_at,
    }


def search_farmers(db: Session, current_user: dict, q: str = "", limit: int = 500) -> list[dict]:
    dealer_filter = None if current_user["role"] == "company_admin" else current_user["dealer_id"]
    return farmer_repo.search_farmers(db, term=q.strip(), dealer_id=dealer_filter, limit=limit)


def register_farmer(db: Session, current_user: dict, payload: FarmerCreate) -> dict:
    mobile = payload.mobile.strip()
    existing = farmer_repo.get_farmer_by_mobile(db, mobile)
    if existing:
        raise AppError(
            "Farmer with this mobile number already exists",
            status_code=409,
            extra={
                "existing_farmer": {
                    "id": str(existing.id),
                    "farmer_code": existing.farmer_code,
                    "full_name": existing.full_name,
                    "mobile": existing.mobile,
                    "village": existing.village,
                    "mandal": existing.mandal,
                    "district": existing.district,
                }
            },
        )

    farmer = farmer_repo.create_farmer(
        db,
        full_name=payload.full_name.strip(),
        mobile=mobile,
        village=payload.village.strip(),
        mandal=payload.mandal.strip(),
        district=payload.district.strip(),
        father_or_spouse_name=payload.father_or_spouse_name,
        land_acres=payload.land_acres,
        primary_crops=payload.primary_crops,
        credit_limit=payload.credit_limit,
        consent_obtained=payload.consent_obtained,
        consent_recorded_at=datetime.now(timezone.utc) if payload.consent_obtained else None,
        created_by_dealer_id=uuid.UUID(current_user["dealer_id"]) if current_user["dealer_id"] else None,
        created_by_user_id=uuid.UUID(current_user["id"]),
    )

    if payload.consent_obtained:
        farmer_repo.create_farmer_consent(
            db,
            farmer_id=farmer.id,
            dealer_id=uuid.UUID(current_user["dealer_id"]) if current_user["dealer_id"] else None,
            recorded_by_user_id=uuid.UUID(current_user["id"]),
            consent_type="credit_sharing",
            notes=payload.consent_notes,
        )

    audit_repo.create_audit_log(
        db,
        actor_user_id=current_user["id"],
        actor_role=current_user["role"],
        entity_type="farmer",
        entity_id=farmer.id,
        action="create_farmer",
        details={"farmer_code": farmer.farmer_code, "mobile": farmer.mobile},
    )
    db.commit()
    db.refresh(farmer)
    return _serialize_farmer(farmer)


def _dispatch_otp(mobile: str, otp: str) -> str | None:
    """
    Pluggable OTP dispatcher.
    Currently no SMS gateway is configured, so we return the OTP preview for in-app verification.
    When MSG91 / Fast2SMS / Twilio is added later, call it here and return None.
    """
    return otp


def request_mobile_update_otp(
    db: Session,
    current_user: dict,
    farmer_id: str,
    payload: FarmerMobileOtpRequest,
) -> dict:
    farmer = farmer_repo.get_farmer_by_id(db, farmer_id)
    if not farmer:
        raise AppError("Farmer not found", status_code=404)

    new_mobile = payload.new_mobile.strip()
    if new_mobile == farmer.mobile:
        raise AppError("New mobile number must be different from current mobile number", status_code=400)

    if farmer_repo.get_farmer_by_mobile(db, new_mobile, exclude_id=farmer_id):
        raise AppError("Another farmer already uses this mobile number", status_code=409)

    otp = f"{secrets.randbelow(900000) + 100000}"
    expires_at = datetime.now(timezone.utc) + timedelta(minutes=5)

    farmer_repo.create_otp_verification(
        db,
        purpose="farmer_mobile_update",
        target_id=farmer.id,
        mobile=new_mobile,
        otp_hash=hash_pin(otp),
        expires_at=expires_at,
        created_by_user_id=uuid.UUID(current_user["id"]),
    )
    db.commit()

    preview_otp = _dispatch_otp(new_mobile, otp)
    res = {
        "message": f"Verification OTP generated for {new_mobile} (valid for 5 minutes)",
        "expires_in_seconds": 300,
    }
    if preview_otp:
        res["dev_otp"] = preview_otp
    return res


def verify_and_update_farmer_mobile(
    db: Session,
    current_user: dict,
    farmer_id: str,
    payload: FarmerMobileOtpVerify,
) -> dict:
    farmer = farmer_repo.get_farmer_by_id(db, farmer_id)
    if not farmer:
        raise AppError("Farmer not found", status_code=404)

    new_mobile = payload.new_mobile.strip()
    if farmer_repo.get_farmer_by_mobile(db, new_mobile, exclude_id=farmer_id):
        raise AppError("Another farmer already uses this mobile number", status_code=409)

    otp_row = farmer_repo.get_latest_active_otp(
        db,
        purpose="farmer_mobile_update",
        target_id=farmer_id,
        mobile=new_mobile,
    )
    if not otp_row:
        raise AppError("No active OTP request found. Please request a new OTP.", status_code=400)

    now = datetime.now(timezone.utc)
    if otp_row.expires_at < now:
        raise AppError("OTP has expired. Please request a new OTP.", status_code=400)

    if otp_row.attempts >= otp_row.max_attempts:
        raise AppError("Maximum OTP attempts exceeded. Please request a new OTP.", status_code=429)

    if not verify_pin(payload.otp.strip(), otp_row.otp_hash):
        otp_row.attempts += 1
        db.commit()
        remaining = otp_row.max_attempts - otp_row.attempts
        raise AppError(f"Invalid OTP. {remaining} attempt(s) remaining.", status_code=400)

    otp_row.verified_at = now
    old_mobile = farmer.mobile
    farmer.mobile = new_mobile

    audit_repo.create_audit_log(
        db,
        actor_user_id=current_user["id"],
        actor_role=current_user["role"],
        entity_type="farmer",
        entity_id=farmer.id,
        action="update_farmer_mobile",
        details={
            "farmer_code": farmer.farmer_code,
            "old_mobile": old_mobile,
            "new_mobile": new_mobile,
            "otp_verified": True,
            "verification_note": payload.verification_note.strip(),
        },
    )
    db.commit()
    db.refresh(farmer)
    return _serialize_farmer(farmer)


def get_farmer_profile(db: Session, current_user: dict, farmer_id: str) -> dict:
    farmer = farmer_repo.get_farmer_by_id(db, farmer_id)
    if not farmer:
        raise AppError("Farmer not found", status_code=404)

    snapshot = farmer_repo.get_farmer_credit_snapshot(db, farmer_id)

    dealer_summary = []
    if current_user["role"] == "company_admin":
        for row in farmer_repo.get_farmer_dealer_summary(db, farmer_id):
            if row["outstanding"] <= 0:
                status = "Paid"
            elif row["has_overdue"]:
                status = "Overdue"
            elif row["due_soon"]:
                status = "Due soon"
            elif row["paid"] > 0:
                status = "Part-paid"
            else:
                status = "Unpaid"
            dealer_summary.append({**row, "status": status})

    dealer_filter = None if current_user["role"] == "company_admin" else current_user["dealer_id"]
    own_sales = ledger_repo.list_credit_sales(db, dealer_id=dealer_filter, farmer_id=farmer_id, limit=100)

    total_outstanding = snapshot["total_outstanding"]
    credit_limit = float(farmer.credit_limit or 0)
    risk_indicators = {
        "has_overdue": snapshot["overdue_amount"] > 0,
        "multi_dealer_exposure": snapshot["active_dealer_count"] >= 2,
        "active_dealer_count": snapshot["active_dealer_count"],
        "credit_limit_exceeded": credit_limit > 0 and total_outstanding > credit_limit,
    }

    return {
        "farmer": _serialize_farmer(farmer),
        "snapshot": snapshot,
        "risk_indicators": risk_indicators,
        "dealer_summary": dealer_summary,
        "sales": own_sales,
    }


def update_farmer_mobile(db: Session, current_user: dict, farmer_id: str, payload: FarmerMobileUpdate) -> dict:
    farmer = farmer_repo.get_farmer_by_id(db, farmer_id)
    if not farmer:
        raise AppError("Farmer not found", status_code=404)

    new_mobile = payload.new_mobile.strip()
    if farmer_repo.get_farmer_by_mobile(db, new_mobile, exclude_id=farmer_id):
        raise AppError("Another farmer already uses this mobile number", status_code=409)

    old_mobile = farmer.mobile
    farmer.mobile = new_mobile
    audit_repo.create_audit_log(
        db,
        actor_user_id=current_user["id"],
        actor_role=current_user["role"],
        entity_type="farmer",
        entity_id=farmer.id,
        action="update_farmer_mobile",
        details={
            "old_mobile": old_mobile,
            "new_mobile": new_mobile,
            "verification_note": payload.verification_note,
        },
    )
    db.commit()
    db.refresh(farmer)
    return _serialize_farmer(farmer)


def _dispatch_otp(mobile: str, otp: str) -> str | None:
    """
    Pluggable OTP dispatcher.
    Currently no SMS gateway is configured, so we return the OTP preview for in-app verification.
    When MSG91 / Fast2SMS / Twilio is added later, call it here and return None.
    """
    return otp


def request_mobile_update_otp(
    db: Session,
    current_user: dict,
    farmer_id: str,
    payload: FarmerMobileOtpRequest,
) -> dict:
    farmer = farmer_repo.get_farmer_by_id(db, farmer_id)
    if not farmer:
        raise AppError("Farmer not found", status_code=404)

    new_mobile = payload.new_mobile.strip()
    if new_mobile == farmer.mobile:
        raise AppError("New mobile number must be different from current mobile number", status_code=400)

    if farmer_repo.get_farmer_by_mobile(db, new_mobile, exclude_id=farmer_id):
        raise AppError("Another farmer already uses this mobile number", status_code=409)

    otp = f"{secrets.randbelow(900000) + 100000}"
    expires_at = datetime.now(timezone.utc) + timedelta(minutes=5)

    farmer_repo.create_otp_verification(
        db,
        purpose="farmer_mobile_update",
        target_id=farmer.id,
        mobile=new_mobile,
        otp_hash=hash_pin(otp),
        expires_at=expires_at,
        created_by_user_id=uuid.UUID(current_user["id"]),
    )
    db.commit()

    preview_otp = _dispatch_otp(new_mobile, otp)
    res = {
        "message": f"Verification OTP generated for {new_mobile} (valid for 5 minutes)",
        "expires_in_seconds": 300,
    }
    if preview_otp:
        res["dev_otp"] = preview_otp
    return res


def verify_and_update_farmer_mobile(
    db: Session,
    current_user: dict,
    farmer_id: str,
    payload: FarmerMobileOtpVerify,
) -> dict:
    farmer = farmer_repo.get_farmer_by_id(db, farmer_id)
    if not farmer:
        raise AppError("Farmer not found", status_code=404)

    new_mobile = payload.new_mobile.strip()
    if farmer_repo.get_farmer_by_mobile(db, new_mobile, exclude_id=farmer_id):
        raise AppError("Another farmer already uses this mobile number", status_code=409)

    otp_row = farmer_repo.get_latest_active_otp(
        db,
        purpose="farmer_mobile_update",
        target_id=farmer_id,
        mobile=new_mobile,
    )
    if not otp_row:
        raise AppError("No active OTP request found. Please request a new OTP.", status_code=400)

    now = datetime.now(timezone.utc)
    if otp_row.expires_at < now:
        raise AppError("OTP has expired. Please request a new OTP.", status_code=400)

    if otp_row.attempts >= otp_row.max_attempts:
        raise AppError("Maximum OTP attempts exceeded. Please request a new OTP.", status_code=429)

    if not verify_pin(payload.otp.strip(), otp_row.otp_hash):
        otp_row.attempts += 1
        db.commit()
        remaining = otp_row.max_attempts - otp_row.attempts
        raise AppError(f"Invalid OTP. {remaining} attempt(s) remaining.", status_code=400)

    otp_row.verified_at = now
    old_mobile = farmer.mobile
    farmer.mobile = new_mobile

    audit_repo.create_audit_log(
        db,
        actor_user_id=current_user["id"],
        actor_role=current_user["role"],
        entity_type="farmer",
        entity_id=farmer.id,
        action="update_farmer_mobile",
        details={
            "farmer_code": farmer.farmer_code,
            "old_mobile": old_mobile,
            "new_mobile": new_mobile,
            "otp_verified": True,
            "verification_note": payload.verification_note.strip(),
        },
    )
    db.commit()
    db.refresh(farmer)
    return _serialize_farmer(farmer)
