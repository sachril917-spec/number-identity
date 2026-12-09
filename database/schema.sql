-- PostgreSQL schema. Never store raw KTP/NIK or document images in searchable tables.
CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  phone_hash CHAR(64) UNIQUE NOT NULL,
  phone_verified_at TIMESTAMPTZ,
  role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user','moderator','admin')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at TIMESTAMPTZ
);
CREATE TABLE phone_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_user_id UUID NOT NULL REFERENCES users(id),
  phone_hash CHAR(64) UNIQUE NOT NULL,
  public_name TEXT NOT NULL CHECK (length(public_name) BETWEEN 1 AND 80),
  category TEXT NOT NULL DEFAULT 'personal',
  discovery_opt_in BOOLEAN NOT NULL DEFAULT FALSE,
  verification_status TEXT NOT NULL DEFAULT 'unverified' CHECK (verification_status IN ('unverified','pending','verified','rejected','expired')),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','suspended','deleted')),
  consent_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE identity_verifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id),
  provider TEXT NOT NULL,
  provider_reference TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('pending','verified','rejected','expired')),
  consent_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(provider, provider_reference)
);
CREATE TABLE community_tags (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  phone_hash CHAR(64) NOT NULL,
  reporter_user_id UUID NOT NULL REFERENCES users(id),
  tag TEXT NOT NULL CHECK (length(tag) BETWEEN 2 AND 40),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(phone_hash, reporter_user_id, tag)
);
CREATE TABLE spam_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  phone_hash CHAR(64) NOT NULL,
  reporter_user_id UUID NOT NULL REFERENCES users(id),
  category TEXT NOT NULL CHECK (category IN ('spam','scam_suspected','harassment','business','other')),
  description TEXT CHECK (description IS NULL OR length(description) <= 500),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','reviewing','accepted','rejected')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE search_events (
  id BIGSERIAL PRIMARY KEY,
  searcher_user_id UUID NOT NULL REFERENCES users(id),
  phone_hash CHAR(64) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE audit_logs (
  id BIGSERIAL PRIMARY KEY,
  actor_user_id UUID REFERENCES users(id),
  action TEXT NOT NULL,
  target_type TEXT,
  target_id TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_profiles_discovery ON phone_profiles(phone_hash) WHERE discovery_opt_in = TRUE AND status = 'active';
CREATE INDEX idx_tags_lookup ON community_tags(phone_hash, status);
CREATE INDEX idx_reports_queue ON spam_reports(status, created_at);
CREATE INDEX idx_search_events_date ON search_events(created_at);

-- Registration, subscriptions and configurable payment settings (v2.0)
CREATE TABLE user_accounts (
  user_id UUID PRIMARY KEY REFERENCES users(id),
  email TEXT NOT NULL UNIQUE,
  terms_consent_at TIMESTAMPTZ,
  email_verified_at TIMESTAMPTZ,
  registration_status TEXT NOT NULL DEFAULT 'pending'
    CHECK (registration_status IN ('pending','approved','rejected','suspended')),
  approved_by UUID REFERENCES users(id),
  approved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE subscription_plans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  price_idr INTEGER NOT NULL CHECK (price_idr >= 0),
  duration_days INTEGER NOT NULL CHECK (duration_days > 0),
  monthly_search_limit INTEGER, -- NULL means unlimited
  active BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
INSERT INTO subscription_plans(code,name,price_idr,duration_days,monthly_search_limit)
VALUES ('free','Gratis',0,30,2), ('premium','Premium',12000,30,NULL)
ON CONFLICT (code) DO NOTHING;

CREATE TABLE payment_settings (
  id SMALLINT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  payment_method TEXT NOT NULL DEFAULT 'gateway',
  bank_name TEXT,
  account_name TEXT,
  account_number_encrypted TEXT,
  premium_plan_id UUID REFERENCES subscription_plans(id),
  updated_by UUID REFERENCES users(id),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id),
  plan_id UUID NOT NULL REFERENCES subscription_plans(id),
  amount_idr INTEGER NOT NULL CHECK (amount_idr > 0),
  provider TEXT NOT NULL,
  provider_reference TEXT UNIQUE,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending','paid','failed','expired','refunded','review_required')),
  paid_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id),
  plan_id UUID NOT NULL REFERENCES subscription_plans(id),
  payment_id UUID REFERENCES payments(id),
  starts_at TIMESTAMPTZ NOT NULL,
  ends_at TIMESTAMPTZ NOT NULL,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','expired','cancelled')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (ends_at > starts_at)
);

CREATE TABLE app_settings (
  setting_key TEXT PRIMARY KEY,
  setting_value JSONB NOT NULL,
  updated_by UUID REFERENCES users(id),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
INSERT INTO app_settings(setting_key,setting_value) VALUES
 ('registration_requires_admin_approval','true'::jsonb),
 ('free_search_limit_per_month','2'::jsonb),
 ('premium_price_idr','12000'::jsonb),
 ('premium_duration_days','30'::jsonb)
ON CONFLICT (setting_key) DO NOTHING;

CREATE INDEX idx_payments_user_status ON payments(user_id,status,created_at DESC);
CREATE INDEX idx_subscriptions_active ON subscriptions(user_id,status,ends_at);
CREATE INDEX idx_user_accounts_review ON user_accounts(registration_status,created_at);


-- Public transfer instructions only. Never store banking credentials or gateway secrets here.
CREATE TABLE payment_public_settings (
  id SMALLINT PRIMARY KEY DEFAULT 1 CHECK (id=1),
  name TEXT,
  account_name TEXT,
  account_number_public TEXT,
  updated_by UUID REFERENCES users(id),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
