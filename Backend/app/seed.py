"""Seed initial Company Admin, Dealers, Products, and sample Farmers/Sales/Payments/Alerts into Supabase PostgreSQL."""
from datetime import date, datetime, timedelta, timezone
from decimal import Decimal
from app.core.database import get_db, init_db_engine
from app.core.security import hash_pin
from app.models.entities import (
    Alert,
    CreditSale,
    CreditSaleItem,
    Dealer,
    Farmer,
    FarmerConsent,
    Payment,
    Product,
    User,
)


def seed():
    init_db_engine()
    db = next(get_db())
    try:
        # 1. Company Admin
        admin_user = db.query(User).filter(User.mobile == "9000000001").first()
        if not admin_user:
            admin_user = User(
                full_name="Sri Raghava Admin",
                mobile="9000000001",
                pin_hash=hash_pin("1234"),
                role="company_admin",
                dealer_id=None,
            )
            db.add(admin_user)
            db.flush()

        # 2. Sample Dealers (2 approved + 1 pending for Admin approval testing)
        dealers_data = [
            ("SRB-D-001", "Lakshmi Agri Agencies", "Ramesh Rao", "9848000001", "Guntur", "Guntur", "Guntur", "approved"),
            ("SRB-D-002", "Kisan Biotech Kendra", "Suresh Reddy", "9848000002", "Tenali", "Tenali", "Guntur", "approved"),
            ("SRB-D-003", "Rythu Mitra Traders", "Prasad Babu", "9848000003", "Mangalagiri", "Mangalagiri", "Guntur", "pending"),
        ]
        dealer_map: dict[str, Dealer] = {}
        dealer_user_map: dict[str, User] = {}
        for code, bname, owner, mobile, village, mandal, district, status in dealers_data:
            dealer = db.query(Dealer).filter(Dealer.dealer_code == code).first()
            if not dealer:
                dealer = Dealer(
                    dealer_code=code,
                    business_name=bname,
                    owner_name=owner,
                    mobile=mobile,
                    village=village,
                    mandal=mandal,
                    district=district,
                    status=status,
                )
                db.add(dealer)
                db.flush()
            dealer_map[code] = dealer

            u = db.query(User).filter(User.mobile == mobile).first()
            if not u:
                u = User(
                    full_name=owner,
                    mobile=mobile,
                    pin_hash=hash_pin("1234"),
                    role="dealer_owner",
                    dealer_id=dealer.id,
                )
                db.add(u)
                db.flush()
            dealer_user_map[code] = u

        # 3. Sample Product Master
        products_data = [
            ("SRB-BIO-101", "Raghava Bio-Grow Liquid (1L)", "Bio-Stimulant", "Bottle", Decimal("650.00")),
            ("SRB-BIO-102", "Raghava Root-Max Granules (5kg)", "Bio-Fertilizer", "Bag", Decimal("850.00")),
            ("SRB-BIO-103", "Raghava Shield Neem Extract (500ml)", "Crop Protection", "Bottle", Decimal("420.00")),
            ("SRB-BIO-104", "Raghava Micro-Nutrients Mix (1kg)", "Micronutrients", "Pack", Decimal("320.00")),
        ]
        product_map: dict[str, Product] = {}
        for sku, name, cat, unit, price in products_data:
            prod = db.query(Product).filter(Product.sku == sku).first()
            if not prod:
                prod = Product(sku=sku, name=name, category=cat, unit=unit, default_price=price)
                db.add(prod)
                db.flush()
            product_map[sku] = prod

        # 4. Dummy Farmers, Credit Sales, Payments & Alerts (only if no farmers exist yet)
        if db.query(Farmer).count() == 0:
            d1 = dealer_map["SRB-D-001"]
            d2 = dealer_map["SRB-D-002"]
            u1 = dealer_user_map["SRB-D-001"]
            u2 = dealer_user_map["SRB-D-002"]
            now = datetime.now(timezone.utc)
            today = date.today()

            f1 = Farmer(
                full_name="Koteswara Rao",
                mobile="9912345001",
                village="Pedakakani",
                mandal="Pedakakani",
                district="Guntur",
                father_or_spouse_name="Subba Rao",
                land_acres=Decimal("4.5"),
                primary_crops="Chilli, Cotton",
                credit_limit=Decimal("25000.00"),
                consent_obtained=True,
                consent_recorded_at=now,
                created_by_dealer_id=d1.id,
                created_by_user_id=u1.id,
            )
            f2 = Farmer(
                full_name="Venkateswarlu N",
                mobile="9912345002",
                village="Duggirala",
                mandal="Duggirala",
                district="Guntur",
                father_or_spouse_name="Ramaiah",
                land_acres=Decimal("3.0"),
                primary_crops="Paddy, Turmeric",
                credit_limit=Decimal("50000.00"),
                consent_obtained=True,
                consent_recorded_at=now,
                created_by_dealer_id=d1.id,
                created_by_user_id=u1.id,
            )
            f3 = Farmer(
                full_name="Srinivasa Reddy",
                mobile="9912345003",
                village="Angalakuduru",
                mandal="Tenali",
                district="Guntur",
                father_or_spouse_name="Narayana Reddy",
                land_acres=Decimal("6.0"),
                primary_crops="Paddy",
                credit_limit=Decimal("50000.00"),
                consent_obtained=True,
                consent_recorded_at=now,
                created_by_dealer_id=d2.id,
                created_by_user_id=u2.id,
            )
            db.add_all([f1, f2, f3])
            db.flush()

            for f, d, u in [(f1, d1, u1), (f2, d1, u1), (f3, d2, u2)]:
                db.add(
                    FarmerConsent(
                        farmer_id=f.id,
                        dealer_id=d.id,
                        recorded_by_user_id=u.id,
                        consent_type="credit_sharing",
                        notes="Consent recorded during initial onboarding",
                    )
                )

            # Sale 1: f1 at Dealer 1 (Part-paid, due soon)
            s1 = CreditSale(
                farmer_id=f1.id,
                dealer_id=d1.id,
                created_by_user_id=u1.id,
                invoice_number="LAA-2026-101",
                sale_date=today - timedelta(days=25),
                due_date=today + timedelta(days=5),
                total_amount=Decimal("10000.00"),
                paid_amount=Decimal("5000.00"),
                payment_status="part_paid",
            )
            # Sale 2: f1 at Dealer 2 (Overdue -> also triggers multi-dealer exposure!)
            s2 = CreditSale(
                farmer_id=f1.id,
                dealer_id=d2.id,
                created_by_user_id=u2.id,
                invoice_number="KBK-2026-204",
                sale_date=today - timedelta(days=45),
                due_date=today - timedelta(days=10),
                total_amount=Decimal("12000.00"),
                paid_amount=Decimal("6000.00"),
                payment_status="overdue",
            )
            # Sale 3: f2 at Dealer 1 (Unpaid)
            s3 = CreditSale(
                farmer_id=f2.id,
                dealer_id=d1.id,
                created_by_user_id=u1.id,
                invoice_number="LAA-2026-108",
                sale_date=today - timedelta(days=5),
                due_date=today + timedelta(days=25),
                total_amount=Decimal("6500.00"),
                paid_amount=Decimal("0.00"),
                payment_status="unpaid",
            )
            # Sale 4: f3 at Dealer 2 (Paid)
            s4 = CreditSale(
                farmer_id=f3.id,
                dealer_id=d2.id,
                created_by_user_id=u2.id,
                invoice_number="KBK-2026-190",
                sale_date=today - timedelta(days=20),
                due_date=today + timedelta(days=10),
                total_amount=Decimal("4200.00"),
                paid_amount=Decimal("4200.00"),
                payment_status="paid",
            )
            db.add_all([s1, s2, s3, s4])
            db.flush()

            p1 = product_map["SRB-BIO-101"]
            p2 = product_map["SRB-BIO-102"]
            p3 = product_map["SRB-BIO-103"]
            db.add_all(
                [
                    CreditSaleItem(credit_sale_id=s1.id, product_id=p1.id, product_name=p1.name, quantity=Decimal("10"), unit_price=Decimal("650"), line_total=Decimal("6500")),
                    CreditSaleItem(credit_sale_id=s1.id, product_id=p2.id, product_name=p2.name, quantity=Decimal("4"), unit_price=Decimal("875"), line_total=Decimal("3500")),
                    CreditSaleItem(credit_sale_id=s2.id, product_id=p2.id, product_name=p2.name, quantity=Decimal("14"), unit_price=Decimal("857.14"), line_total=Decimal("12000")),
                    CreditSaleItem(credit_sale_id=s3.id, product_id=p1.id, product_name=p1.name, quantity=Decimal("10"), unit_price=Decimal("650"), line_total=Decimal("6500")),
                    CreditSaleItem(credit_sale_id=s4.id, product_id=p3.id, product_name=p3.name, quantity=Decimal("10"), unit_price=Decimal("420"), line_total=Decimal("4200")),
                ]
            )

            db.add_all(
                [
                    Payment(
                        credit_sale_id=s1.id,
                        farmer_id=f1.id,
                        dealer_id=d1.id,
                        recorded_by_user_id=u1.id,
                        amount=Decimal("5000.00"),
                        payment_date=today - timedelta(days=10),
                        payment_method="upi",
                        reference_number="UPI-9848001122",
                    ),
                    Payment(
                        credit_sale_id=s2.id,
                        farmer_id=f1.id,
                        dealer_id=d2.id,
                        recorded_by_user_id=u2.id,
                        amount=Decimal("6000.00"),
                        payment_date=today - timedelta(days=20),
                        payment_method="cash",
                    ),
                    Payment(
                        credit_sale_id=s4.id,
                        farmer_id=f3.id,
                        dealer_id=d2.id,
                        recorded_by_user_id=u2.id,
                        amount=Decimal("4200.00"),
                        payment_date=today - timedelta(days=3),
                        payment_method="bank",
                        reference_number="NEFT-445566",
                    ),
                ]
            )

            db.add_all(
                [
                    Alert(
                        dealer_id=d1.id,
                        farmer_id=f1.id,
                        alert_type="multi_dealer_exposure",
                        severity="warning",
                        message="Koteswara Rao has active credit balances across 2 dealers (Lakshmi Agri Agencies & Kisan Biotech Kendra).",
                    ),
                    Alert(
                        dealer_id=d2.id,
                        farmer_id=f1.id,
                        alert_type="overdue",
                        severity="critical",
                        message="Bill KBK-2026-204 for Koteswara Rao is overdue by 10 days (₹6,000 remaining).",
                    ),
                ]
            )

        db.commit()
        print("Seed completed successfully.")
    finally:
        db.close()


if __name__ == "__main__":
    seed()
