import uuid
from sqlalchemy.orm import Session

from app.core.exceptions import AppError
from app.core.security import hash_pin
from app.repository import admin_repo, audit_repo
from app.schemas.admin import (
    DealerCreate,
    DealerStatusUpdate,
    ProductCreate,
    ProductUpdate,
    UserCreate,
)


def _serialize_dealer(d) -> dict:
    return {
        "id": str(d.id),
        "dealer_code": d.dealer_code,
        "business_name": d.business_name,
        "owner_name": d.owner_name,
        "mobile": d.mobile,
        "village": d.village,
        "mandal": d.mandal,
        "district": d.district,
        "gst_number": d.gst_number,
        "status": d.status,
        "default_credit_limit": float(d.default_credit_limit or 0),
        "created_at": d.created_at,
    }


def _serialize_product(p) -> dict:
    return {
        "id": str(p.id),
        "sku": p.sku,
        "name": p.name,
        "category": p.category,
        "unit": p.unit,
        "default_price": float(p.default_price or 0),
        "is_active": p.is_active,
        "created_at": p.created_at,
    }


def list_dealers(db: Session, status: str | None = None) -> list[dict]:
    return [_serialize_dealer(d) for d in admin_repo.list_dealers(db, status=status)]


def create_dealer(db: Session, current_user: dict, payload: DealerCreate) -> dict:
    code = payload.dealer_code.strip().upper()
    mobile = payload.mobile.strip()
    if admin_repo.get_dealer_by_code_or_mobile(db, code, mobile):
        raise AppError("Dealer with this code or mobile number already exists", status_code=409)

    dealer = admin_repo.create_dealer(
        db,
        dealer_code=code,
        business_name=payload.business_name.strip(),
        owner_name=payload.owner_name.strip(),
        mobile=mobile,
        village=payload.village,
        mandal=payload.mandal,
        district=payload.district,
        gst_number=payload.gst_number,
        status="approved",
        default_credit_limit=payload.default_credit_limit,
    )

    if not admin_repo.get_user_by_mobile(db, mobile):
        admin_repo.create_user(
            db,
            full_name=payload.owner_name.strip(),
            mobile=mobile,
            pin_hash=hash_pin(payload.owner_pin),
            role="dealer_owner",
            dealer_id=dealer.id,
        )

    audit_repo.create_audit_log(
        db,
        actor_user_id=current_user["id"],
        actor_role=current_user["role"],
        entity_type="dealer",
        entity_id=dealer.id,
        action="create_dealer",
        details={"dealer_code": dealer.dealer_code, "business_name": dealer.business_name},
    )
    db.commit()
    db.refresh(dealer)
    return _serialize_dealer(dealer)


def update_dealer_status(db: Session, current_user: dict, dealer_id: str, payload: DealerStatusUpdate) -> dict:
    dealer = admin_repo.get_dealer_by_id(db, dealer_id)
    if not dealer:
        raise AppError("Dealer not found", status_code=404)
    dealer.status = payload.status
    audit_repo.create_audit_log(
        db,
        actor_user_id=current_user["id"],
        actor_role=current_user["role"],
        entity_type="dealer",
        entity_id=dealer.id,
        action="update_dealer_status",
        details={"status": payload.status},
    )
    db.commit()
    db.refresh(dealer)
    return _serialize_dealer(dealer)


def list_users(db: Session, current_user: dict) -> list[dict]:
    dealer_filter = None if current_user["role"] == "company_admin" else current_user["dealer_id"]
    return admin_repo.list_users(db, dealer_id=dealer_filter)


def create_user(db: Session, current_user: dict, payload: UserCreate) -> dict:
    if current_user["role"] == "dealer_owner":
        if payload.role != "dealer_staff":
            raise AppError("Dealer owners can only create dealer staff", status_code=403)
        dealer_id = current_user["dealer_id"]
    else:
        dealer_id = payload.dealer_id

    if payload.role in ("dealer_owner", "dealer_staff") and not dealer_id:
        raise AppError("dealer_id is required for dealer roles", status_code=400)

    mobile = payload.mobile.strip()
    if admin_repo.get_user_by_mobile(db, mobile):
        raise AppError("Mobile number already registered", status_code=409)

    user = admin_repo.create_user(
        db,
        full_name=payload.full_name.strip(),
        mobile=mobile,
        pin_hash=hash_pin(payload.pin),
        role=payload.role,
        dealer_id=uuid.UUID(dealer_id) if (payload.role != "company_admin" and dealer_id) else None,
    )
    audit_repo.create_audit_log(
        db,
        actor_user_id=current_user["id"],
        actor_role=current_user["role"],
        entity_type="user",
        entity_id=user.id,
        action="create_user",
        details={"role": user.role, "mobile": user.mobile},
    )
    db.commit()
    db.refresh(user)
    return {
        "id": str(user.id),
        "full_name": user.full_name,
        "mobile": user.mobile,
        "role": user.role,
        "dealer_id": str(user.dealer_id) if user.dealer_id else None,
        "is_active": user.is_active,
        "created_at": user.created_at,
    }


def list_products(db: Session, active_only: bool = False) -> list[dict]:
    return [_serialize_product(p) for p in admin_repo.list_products(db, active_only=active_only)]


def create_product(db: Session, current_user: dict, payload: ProductCreate) -> dict:
    sku = payload.sku.strip().upper()
    if admin_repo.get_product_by_sku(db, sku):
        raise AppError("Product SKU already exists", status_code=409)

    product = admin_repo.create_product(
        db,
        sku=sku,
        name=payload.name.strip(),
        category=payload.category,
        unit=payload.unit.strip(),
        default_price=payload.default_price,
    )
    audit_repo.create_audit_log(
        db,
        actor_user_id=current_user["id"],
        actor_role=current_user["role"],
        entity_type="product",
        entity_id=product.id,
        action="create_product",
        details={"sku": product.sku, "name": product.name},
    )
    db.commit()
    db.refresh(product)
    return _serialize_product(product)


def update_product(db: Session, current_user: dict, product_id: str, payload: ProductUpdate) -> dict:
    updates = payload.model_dump(exclude_unset=True)
    if not updates:
        raise AppError("No fields provided for update", status_code=400)

    product = admin_repo.get_product_by_id(db, product_id)
    if not product:
        raise AppError("Product not found", status_code=404)

    for key, value in updates.items():
        setattr(product, key, value)

    audit_repo.create_audit_log(
        db,
        actor_user_id=current_user["id"],
        actor_role=current_user["role"],
        entity_type="product",
        entity_id=product.id,
        action="update_product",
        details=updates,
    )
    db.commit()
    db.refresh(product)
    return _serialize_product(product)


def list_audit_logs(db: Session, limit: int = 100) -> list[dict]:
    return audit_repo.list_audit_logs(db, limit=limit)
