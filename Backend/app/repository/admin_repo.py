from datetime import datetime, timezone
import uuid
from sqlalchemy import or_
from sqlalchemy.orm import Session

from app.models.entities import Dealer, Product, User


# --- Users ---
def get_user_with_dealer_by_mobile(db: Session, mobile: str) -> tuple[User, Dealer | None] | None:
    return (
        db.query(User, Dealer)
        .outerjoin(Dealer, User.dealer_id == Dealer.id)
        .filter(User.mobile == mobile)
        .first()
    )


def get_user_by_id(db: Session, user_id: str) -> User | None:
    return db.query(User).filter(User.id == uuid.UUID(user_id)).first()


def get_user_by_mobile(db: Session, mobile: str) -> User | None:
    return db.query(User).filter(User.mobile == mobile).first()


def touch_last_login(db: Session, user: User) -> None:
    user.last_login_at = datetime.now(timezone.utc)


def list_users(db: Session, dealer_id: str | None = None) -> list[dict]:
    query = db.query(User, Dealer.business_name.label("dealer_name")).outerjoin(
        Dealer, User.dealer_id == Dealer.id
    )
    if dealer_id:
        query = query.filter(User.dealer_id == uuid.UUID(dealer_id))
    rows = query.order_by(User.created_at.desc()).all()
    return [
        {
            "id": str(u.id),
            "full_name": u.full_name,
            "mobile": u.mobile,
            "role": u.role,
            "dealer_id": str(u.dealer_id) if u.dealer_id else None,
            "dealer_name": dealer_name,
            "is_active": u.is_active,
            "last_login_at": u.last_login_at,
            "created_at": u.created_at,
        }
        for u, dealer_name in rows
    ]


def create_user(db: Session, **fields) -> User:
    user = User(**fields)
    db.add(user)
    db.flush()
    return user


# --- Dealers ---
def list_dealers(db: Session, status: str | None = None) -> list[Dealer]:
    query = db.query(Dealer)
    if status:
        query = query.filter(Dealer.status == status)
    return query.order_by(Dealer.created_at.desc()).all()


def get_dealer_by_code_or_mobile(db: Session, dealer_code: str, mobile: str) -> Dealer | None:
    return (
        db.query(Dealer)
        .filter(or_(Dealer.dealer_code == dealer_code, Dealer.mobile == mobile))
        .first()
    )


def get_dealer_by_id(db: Session, dealer_id: str) -> Dealer | None:
    return db.query(Dealer).filter(Dealer.id == uuid.UUID(dealer_id)).first()


def create_dealer(db: Session, **fields) -> Dealer:
    dealer = Dealer(**fields)
    db.add(dealer)
    db.flush()
    return dealer


# --- Products ---
def list_products(db: Session, active_only: bool = False) -> list[Product]:
    query = db.query(Product)
    if active_only:
        query = query.filter(Product.is_active.is_(True))
    return query.order_by(Product.name.asc()).all()


def get_product_by_sku(db: Session, sku: str) -> Product | None:
    return db.query(Product).filter(Product.sku == sku).first()


def get_product_by_id(db: Session, product_id: str) -> Product | None:
    return db.query(Product).filter(Product.id == uuid.UUID(product_id)).first()


def create_product(db: Session, **fields) -> Product:
    product = Product(**fields)
    db.add(product)
    db.flush()
    return product
