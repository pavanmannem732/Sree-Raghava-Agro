-- Phase 1 Enhancement: Scalable OTP Verification Table
-- Supports farmer mobile updates now (dev/fallback) and plugs into any SMS/WhatsApp gateway later.

CREATE TABLE IF NOT EXISTS otp_verifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    purpose VARCHAR(40) NOT NULL,
    target_id UUID NOT NULL,
    mobile VARCHAR(15) NOT NULL,
    otp_hash TEXT NOT NULL,
    attempts INTEGER NOT NULL DEFAULT 0,
    max_attempts INTEGER NOT NULL DEFAULT 5,
    expires_at TIMESTAMPTZ NOT NULL,
    verified_at TIMESTAMPTZ,
    created_by_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_otp_target ON otp_verifications(purpose, target_id, mobile, created_at DESC);
