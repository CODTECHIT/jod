-- JOD Production PostgreSQL Schema

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  jod_id TEXT UNIQUE NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('male', 'female', 'admin')),
  admin_role TEXT,
  name TEXT NOT NULL,
  display_name TEXT NOT NULL,
  email TEXT NOT NULL DEFAULT '',
  mobile TEXT NOT NULL DEFAULT '',
  password_hash TEXT NOT NULL,
  dob TEXT NOT NULL DEFAULT '',
  age INTEGER NOT NULL DEFAULT 18,
  city TEXT NOT NULL DEFAULT '',
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION,
  location_label TEXT,
  languages JSONB NOT NULL DEFAULT '[]'::jsonb,
  interests JSONB NOT NULL DEFAULT '[]'::jsonb,
  bio TEXT NOT NULL DEFAULT '',
  avatar_url TEXT NOT NULL DEFAULT '',
  photos JSONB NOT NULL DEFAULT '[]'::jsonb,
  ai_avatar_url TEXT,
  ai_avatar_style TEXT,
  is_ai_avatar_active BOOLEAN NOT NULL DEFAULT FALSE,
  mobile_verified BOOLEAN NOT NULL DEFAULT FALSE,
  email_verified BOOLEAN NOT NULL DEFAULT FALSE,
  age_consent_accepted BOOLEAN NOT NULL DEFAULT FALSE,
  status TEXT NOT NULL DEFAULT 'Active' CHECK (status IN ('Active', 'Suspended', 'Pending', 'Inactive')),
  suspension_reason TEXT,
  created_at TEXT NOT NULL,
  created_ts TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  -- Male wallet & allowances
  purchased_coins INTEGER NOT NULL DEFAULT 0,
  bonus_coins INTEGER NOT NULL DEFAULT 0,
  free_audio_seconds INTEGER NOT NULL DEFAULT 0,
  free_video_seconds INTEGER NOT NULL DEFAULT 0,
  free_chat_messages INTEGER NOT NULL DEFAULT 0,
  free_talk_expiry TEXT NOT NULL DEFAULT '',
  daily_check_in_day INTEGER NOT NULL DEFAULT 0,
  last_check_in_date TEXT,
  favourites JSONB NOT NULL DEFAULT '[]'::jsonb,

  -- Female creator & earnings
  verification_status TEXT NOT NULL DEFAULT 'Pending' CHECK (verification_status IN ('Pending', 'Approved', 'Rejected')),
  verification_rejection_reason TEXT,
  verification_next_step TEXT,
  selfie_status TEXT NOT NULL DEFAULT 'Pending' CHECK (selfie_status IN ('Verified', 'Pending', 'Rejected')),
  identity_status TEXT NOT NULL DEFAULT 'Pending' CHECK (identity_status IN ('Verified', 'Pending', 'Rejected')),
  selfie_url TEXT,
  id_document_url TEXT,
  custom_designation TEXT,
  assigned_shift TEXT,
  allowed_pages JSONB NOT NULL DEFAULT '[]'::jsonb,
  availability_status TEXT NOT NULL DEFAULT 'Offline' CHECK (availability_status IN ('Online', 'Busy', 'Offline')),
  availability JSONB NOT NULL DEFAULT '{}'::jsonb,
  rating NUMERIC(4,2) NOT NULL DEFAULT 0,
  rating_count INTEGER NOT NULL DEFAULT 0,
  available_earnings NUMERIC(12,2) NOT NULL DEFAULT 0,
  pending_earnings NUMERIC(12,2) NOT NULL DEFAULT 0,
  lifetime_earnings NUMERIC(12,2) NOT NULL DEFAULT 0,
  total_paid NUMERIC(12,2) NOT NULL DEFAULT 0,
  today_earnings NUMERIC(12,2) NOT NULL DEFAULT 0,
  featured_placement TEXT,
  featured_priority TEXT,
  is_featured BOOLEAN NOT NULL DEFAULT FALSE,

  -- Shared settings
  privacy JSONB NOT NULL DEFAULT '{}'::jsonb,
  notification_settings JSONB NOT NULL DEFAULT '{}'::jsonb,
  blocked_user_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
  two_factor_enabled BOOLEAN NOT NULL DEFAULT FALSE
);

ALTER TABLE users ADD COLUMN IF NOT EXISTS selfie_url TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS id_document_url TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS custom_designation TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS assigned_shift TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS allowed_pages JSONB NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE users ADD COLUMN IF NOT EXISTS latitude DOUBLE PRECISION;
ALTER TABLE users ADD COLUMN IF NOT EXISTS longitude DOUBLE PRECISION;
ALTER TABLE users ADD COLUMN IF NOT EXISTS location_label TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS nickname TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS kyc_doc_type TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS voice_verification_url TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS voice_prompt_text TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS voice_status TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS pan_number TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS bank_account_number TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS upi_id TEXT;

CREATE INDEX IF NOT EXISTS idx_users_role_status ON users(role, status);
CREATE INDEX IF NOT EXISTS idx_users_email ON users(LOWER(email));
CREATE INDEX IF NOT EXISTS idx_users_mobile ON users(mobile);
CREATE INDEX IF NOT EXISTS idx_users_availability ON users(role, availability_status) WHERE role = 'female';

CREATE TABLE IF NOT EXISTS bank_accounts (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  account_holder TEXT NOT NULL,
  bank_name TEXT NOT NULL,
  account_number_masked TEXT NOT NULL,
  ifsc TEXT NOT NULL,
  upi_id TEXT,
  verified BOOLEAN NOT NULL DEFAULT FALSE,
  is_primary BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_bank_accounts_user ON bank_accounts(user_id);

CREATE TABLE IF NOT EXISTS app_state_tables (
  collection_key TEXT NOT NULL,
  item_id TEXT NOT NULL,
  payload JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (collection_key, item_id)
);
CREATE INDEX IF NOT EXISTS idx_app_state_collection ON app_state_tables(collection_key);

CREATE TABLE IF NOT EXISTS app_singletons (
  config_key TEXT PRIMARY KEY,
  payload JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS coin_ledger (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL,
  user_id TEXT NOT NULL,
  user_name TEXT NOT NULL,
  type TEXT NOT NULL,
  delta INTEGER NOT NULL,
  balance_after INTEGER NOT NULL,
  description TEXT NOT NULL,
  reference_id TEXT,
  created_at TEXT NOT NULL,
  created_ts TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_coin_ledger_user ON coin_ledger(user_id, created_ts DESC);

CREATE TABLE IF NOT EXISTS earning_ledger (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL,
  creator_id TEXT NOT NULL,
  creator_name TEXT NOT NULL,
  counterparty_name TEXT NOT NULL,
  service TEXT NOT NULL,
  billable_minutes NUMERIC(10,2) NOT NULL DEFAULT 0,
  rate_label TEXT NOT NULL,
  amount_inr NUMERIC(12,2) NOT NULL DEFAULT 0,
  settlement_status TEXT NOT NULL,
  session_code TEXT,
  created_at TEXT NOT NULL,
  created_ts TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_earning_ledger_creator ON earning_ledger(creator_id, created_ts DESC);

CREATE TABLE IF NOT EXISTS audit_logs (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL,
  admin_name TEXT NOT NULL,
  module TEXT NOT NULL,
  action TEXT NOT NULL,
  timestamp TEXT NOT NULL,
  result TEXT NOT NULL,
  created_ts TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_audit_logs_ts ON audit_logs(created_ts DESC);
