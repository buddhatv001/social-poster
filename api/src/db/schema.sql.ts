export const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  username VARCHAR(64) NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role VARCHAR(16) NOT NULL DEFAULT 'admin',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_signed_in TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS accounts (
  id SERIAL PRIMARY KEY,
  platform VARCHAR(32) NOT NULL,
  username VARCHAR(255) NOT NULL,
  email VARCHAR(320),
  display_name VARCHAR(255),
  credentials JSONB NOT NULL DEFAULT '{}'::jsonb,
  proxy_session_id VARCHAR(64),
  health_status VARCHAR(32) NOT NULL DEFAULT 'unknown',
  health_reason TEXT,
  enabled BOOLEAN NOT NULL DEFAULT true,
  notes TEXT,
  warmup_started_at TIMESTAMPTZ,
  posts_today INT NOT NULL DEFAULT 0,
  posts_total INT NOT NULL DEFAULT 0,
  last_posted_at TIMESTAMPTZ,
  last_checked_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (platform, username)
);
CREATE INDEX IF NOT EXISTS accounts_platform_idx ON accounts(platform);
CREATE INDEX IF NOT EXISTS accounts_health_idx ON accounts(health_status);

CREATE TABLE IF NOT EXISTS campaigns (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  status VARCHAR(16) NOT NULL DEFAULT 'active',
  ramp_schedule JSONB NOT NULL DEFAULT '[3,4,5,6,7,8,9]'::jsonb,
  placeholders JSONB NOT NULL DEFAULT '{}'::jsonb,
  min_delay_sec INT NOT NULL DEFAULT 45,
  max_delay_sec INT NOT NULL DEFAULT 180,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS campaign_accounts (
  campaign_id INT NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
  account_id INT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  PRIMARY KEY (campaign_id, account_id)
);

CREATE TABLE IF NOT EXISTS content_assets (
  id SERIAL PRIMARY KEY,
  campaign_id INT REFERENCES campaigns(id) ON DELETE SET NULL,
  filename VARCHAR(255) NOT NULL,
  mime_type VARCHAR(128) NOT NULL,
  kind VARCHAR(16) NOT NULL DEFAULT 'image',
  size_bytes INT NOT NULL DEFAULT 0,
  storage_key TEXT NOT NULL,
  url TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS caption_variants (
  id SERIAL PRIMARY KEY,
  campaign_id INT NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
  platform VARCHAR(32) NOT NULL,
  text TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS caption_variants_camp_plat_idx ON caption_variants(campaign_id, platform);

CREATE TABLE IF NOT EXISTS scheduled_posts (
  id SERIAL PRIMARY KEY,
  campaign_id INT REFERENCES campaigns(id) ON DELETE SET NULL,
  account_id INT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  platform VARCHAR(32) NOT NULL,
  caption TEXT NOT NULL,
  asset_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
  scheduled_at TIMESTAMPTZ NOT NULL,
  status VARCHAR(16) NOT NULL DEFAULT 'pending',
  attempts INT NOT NULL DEFAULT 0,
  last_error TEXT,
  external_id TEXT,
  external_url TEXT,
  source VARCHAR(32) NOT NULL DEFAULT 'manual',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS scheduled_posts_due_idx ON scheduled_posts(status, scheduled_at);
CREATE INDEX IF NOT EXISTS scheduled_posts_acct_idx ON scheduled_posts(account_id);

CREATE TABLE IF NOT EXISTS post_logs (
  id SERIAL PRIMARY KEY,
  scheduled_post_id INT REFERENCES scheduled_posts(id) ON DELETE SET NULL,
  account_id INT REFERENCES accounts(id) ON DELETE SET NULL,
  platform VARCHAR(32) NOT NULL,
  level VARCHAR(16) NOT NULL DEFAULT 'info',
  message TEXT NOT NULL,
  data JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS post_logs_created_idx ON post_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS post_logs_acct_idx ON post_logs(account_id);

CREATE TABLE IF NOT EXISTS account_state (
  account_id INT PRIMARY KEY REFERENCES accounts(id) ON DELETE CASCADE,
  consecutive_failures INT NOT NULL DEFAULT 0,
  last_success_at TIMESTAMPTZ,
  last_failure_at TIMESTAMPTZ,
  next_eligible_at TIMESTAMPTZ,
  data JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS settings (
  key VARCHAR(64) PRIMARY KEY,
  value JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
`;
