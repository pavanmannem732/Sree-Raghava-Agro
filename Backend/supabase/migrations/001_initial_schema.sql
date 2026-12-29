-- Sri Raghava Biotech - Farmer Credit Management App
-- Phase 1 (MVP) Supabase PostgreSQL Schema
-- Run this in Supabase SQL Editor or via psql migration

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Dealers (approved by Company Admin)
CREATE TABLE IF NOT EXISTS dealers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    dealer_code VARCHAR(32) UNIQUE NOT NULL,
    business_name VARCHAR(200) NOT NULL,
    owner_name VARCHAR(150) NOT NULL,
    mobile VARCHAR(15) UNIQUE NOT NULL,
    village VARCHAR(120),
    mandal VARCHAR(120),
    district VARCHAR(120),
    gst_number VARCHAR(32),
    status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'suspended')),
    default_credit_limit NUMERIC(12, 2) DEFAULT 50000.00,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Users (Company Admin, Dealer Owner, Dealer Staff)
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    full_name VARCHAR(150) NOT NULL,
    mobile VARCHAR(15) UNIQUE NOT NULL,
    pin_hash TEXT NOT NULL,
    role VARCHAR(30) NOT NULL CHECK (role IN ('company_admin', 'dealer_owner', 'dealer_staff')),
    dealer_id UUID REFERENCES dealers(id) ON DELETE SET NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    last_login_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Product Master (managed by Company Admin)
CREATE TABLE IF NOT EXISTS products (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    sku VARCHAR(50) UNIQUE NOT NULL,
    name VARCHAR(200) NOT NULL,
    category VARCHAR(100),
    unit VARCHAR(30) NOT NULL DEFAULT 'Unit',
    default_price NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Farmers (One Farmer - One Profile across network)
CREATE SEQUENCE IF NOT EXISTS farmer_code_seq START 1001;

CREATE TABLE IF NOT EXISTS farmers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    farmer_code VARCHAR(32) UNIQUE NOT NULL DEFAULT ('SRB-F-' || LPAD(nextval('farmer_code_seq')::TEXT, 5, '0')),
    full_name VARCHAR(150) NOT NULL,
    mobile VARCHAR(15) UNIQUE NOT NULL,
    village VARCHAR(120) NOT NULL,
    mandal VARCHAR(120) NOT NULL,
    district VARCHAR(120) NOT NULL,
    father_or_spouse_name VARCHAR(150),
    land_acres NUMERIC(8, 2),
    primary_crops VARCHAR(250),
    credit_limit NUMERIC(12, 2) NOT NULL DEFAULT 50000.00,
    consent_obtained BOOLEAN NOT NULL DEFAULT FALSE,
    consent_recorded_at TIMESTAMPTZ,
    created_by_dealer_id UUID REFERENCES dealers(id) ON DELETE SET NULL,
    created_by_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_farmers_mobile ON farmers(mobile);
CREATE INDEX IF NOT EXISTS idx_farmers_code ON farmers(farmer_code);

-- 5. Farmer Consent Records (privacy & compliance log)
CREATE TABLE IF NOT EXISTS farmer_consents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    farmer_id UUID NOT NULL REFERENCES farmers(id) ON DELETE CASCADE,
    dealer_id UUID REFERENCES dealers(id) ON DELETE SET NULL,
    recorded_by_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    consent_type VARCHAR(40) NOT NULL DEFAULT 'credit_sharing' CHECK (consent_type IN ('credit_sharing', 'withdrawal')),
    notes TEXT,
    recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Credit Sales (Dealer Credit Ledger)
CREATE SEQUENCE IF NOT EXISTS tx_code_seq START 10001;

CREATE TABLE IF NOT EXISTS credit_sales (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    transaction_code VARCHAR(40) UNIQUE NOT NULL DEFAULT ('TXN-' || LPAD(nextval('tx_code_seq')::TEXT, 6, '0')),
    farmer_id UUID NOT NULL REFERENCES farmers(id) ON DELETE RESTRICT,
    dealer_id UUID NOT NULL REFERENCES dealers(id) ON DELETE RESTRICT,
    created_by_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    invoice_number VARCHAR(80) NOT NULL,
    sale_date DATE NOT NULL DEFAULT CURRENT_DATE,
    due_date DATE NOT NULL,
    total_amount NUMERIC(12, 2) NOT NULL CHECK (total_amount > 0),
    paid_amount NUMERIC(12, 2) NOT NULL DEFAULT 0.00 CHECK (paid_amount >= 0),
    adjusted_amount NUMERIC(12, 2) NOT NULL DEFAULT 0.00 CHECK (adjusted_amount >= 0),
    payment_status VARCHAR(20) NOT NULL DEFAULT 'unpaid' CHECK (payment_status IN ('unpaid', 'part_paid', 'paid', 'overdue')),
    notes TEXT,
    is_reversed BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_credit_sales_farmer ON credit_sales(farmer_id);
CREATE INDEX IF NOT EXISTS idx_credit_sales_dealer ON credit_sales(dealer_id);
CREATE INDEX IF NOT EXISTS idx_credit_sales_due_date ON credit_sales(due_date);

-- 7. Credit Sale Line Items
CREATE TABLE IF NOT EXISTS credit_sale_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    credit_sale_id UUID NOT NULL REFERENCES credit_sales(id) ON DELETE CASCADE,
    product_id UUID REFERENCES products(id) ON DELETE SET NULL,
    product_name VARCHAR(200) NOT NULL,
    quantity NUMERIC(10, 2) NOT NULL CHECK (quantity > 0),
    unit_price NUMERIC(12, 2) NOT NULL CHECK (unit_price >= 0),
    line_total NUMERIC(12, 2) NOT NULL CHECK (line_total >= 0)
);

-- 8. Payments (supports partial & multiple payments per bill)
CREATE SEQUENCE IF NOT EXISTS pay_code_seq START 10001;

CREATE TABLE IF NOT EXISTS payments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    payment_code VARCHAR(40) UNIQUE NOT NULL DEFAULT ('PAY-' || LPAD(nextval('pay_code_seq')::TEXT, 6, '0')),
    credit_sale_id UUID NOT NULL REFERENCES credit_sales(id) ON DELETE RESTRICT,
    farmer_id UUID NOT NULL REFERENCES farmers(id) ON DELETE RESTRICT,
    dealer_id UUID NOT NULL REFERENCES dealers(id) ON DELETE RESTRICT,
    recorded_by_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    amount NUMERIC(12, 2) NOT NULL CHECK (amount > 0),
    payment_date DATE NOT NULL DEFAULT CURRENT_DATE,
    payment_method VARCHAR(20) NOT NULL CHECK (payment_method IN ('cash', 'upi', 'bank', 'other')),
    reference_number VARCHAR(120),
    receipt_url TEXT,
    notes TEXT,
    is_reversed BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_payments_sale ON payments(credit_sale_id);
CREATE INDEX IF NOT EXISTS idx_payments_farmer ON payments(farmer_id);
CREATE INDEX IF NOT EXISTS idx_payments_dealer ON payments(dealer_id);

-- 9. Credit Adjustments / Returns / Reversals (never silently delete)
CREATE TABLE IF NOT EXISTS credit_adjustments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    credit_sale_id UUID NOT NULL REFERENCES credit_sales(id) ON DELETE RESTRICT,
    farmer_id UUID NOT NULL REFERENCES farmers(id) ON DELETE RESTRICT,
    dealer_id UUID NOT NULL REFERENCES dealers(id) ON DELETE RESTRICT,
    created_by_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    adjustment_type VARCHAR(30) NOT NULL CHECK (adjustment_type IN ('credit_note', 'return', 'reversal', 'discount')),
    amount NUMERIC(12, 2) NOT NULL CHECK (amount > 0),
    reason TEXT NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'approved' CHECK (status IN ('pending', 'approved', 'rejected')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 10. In-App Alerts & Risk Indicators
CREATE TABLE IF NOT EXISTS alerts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    dealer_id UUID REFERENCES dealers(id) ON DELETE CASCADE,
    farmer_id UUID REFERENCES farmers(id) ON DELETE CASCADE,
    alert_type VARCHAR(40) NOT NULL CHECK (alert_type IN ('due_soon', 'overdue', 'multi_dealer_exposure', 'credit_limit_exceeded')),
    severity VARCHAR(20) NOT NULL DEFAULT 'warning' CHECK (severity IN ('info', 'warning', 'critical')),
    message TEXT NOT NULL,
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 11. Audit Logs (Immutable trail of who created/changed each record and when)
CREATE TABLE IF NOT EXISTS audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    actor_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    actor_role VARCHAR(30),
    entity_type VARCHAR(50) NOT NULL,
    entity_id UUID,
    action VARCHAR(50) NOT NULL,
    details JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_entity ON audit_logs(entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON audit_logs(created_at DESC);
