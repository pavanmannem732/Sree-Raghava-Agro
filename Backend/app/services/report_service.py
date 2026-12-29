from sqlalchemy.orm import Session
from app.repository import report_repo


def get_dashboard_summary(db: Session, current_user: dict) -> dict:
    is_admin = current_user["role"] == "company_admin"
    dealer_filter = None if is_admin else current_user["dealer_id"]
    return {
        "kpis": report_repo.get_dashboard_kpis(db, dealer_id=dealer_filter),
        "dealer_counts": report_repo.get_dealer_counts(db) if is_admin else None,
    }


def dealer_wise_report(db: Session) -> list[dict]:
    return report_repo.dealer_wise_report(db)


def farmer_wise_report(db: Session, current_user: dict) -> list[dict]:
    dealer_filter = None if current_user["role"] == "company_admin" else current_user["dealer_id"]
    return report_repo.farmer_wise_report(db, dealer_id=dealer_filter)


def overdue_report(db: Session, current_user: dict) -> list[dict]:
    dealer_filter = None if current_user["role"] == "company_admin" else current_user["dealer_id"]
    return report_repo.overdue_report(db, dealer_id=dealer_filter)


def collections_report(db: Session, current_user: dict, period: str = "daily") -> list[dict]:
    dealer_filter = None if current_user["role"] == "company_admin" else current_user["dealer_id"]
    return report_repo.collections_report(db, period=period, dealer_id=dealer_filter)


def product_wise_report(db: Session, current_user: dict) -> list[dict]:
    dealer_filter = None if current_user["role"] == "company_admin" else current_user["dealer_id"]
    return report_repo.product_wise_report(db, dealer_id=dealer_filter)
