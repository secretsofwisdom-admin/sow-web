-- Secrets of Wisdom — customer portal schema (Cloudflare D1)
-- Apply with:  npx wrangler d1 execute sow-portal --remote --file=./schema.sql
-- (fresh database only; an existing one is brought up to date by migrations/)

CREATE TABLE IF NOT EXISTS customers (
  id             TEXT PRIMARY KEY,
  email          TEXT UNIQUE NOT NULL,
  name           TEXT,
  newsletter     INTEGER NOT NULL DEFAULT 0,
  created_at     INTEGER NOT NULL,
  password_hash  TEXT,                      -- PBKDF2 string; NULL for email-link-only accounts
  email_verified INTEGER NOT NULL DEFAULT 0, -- 1 once ownership proven (link click or reset)
  folders_seeded INTEGER NOT NULL DEFAULT 0  -- 1 once the starter folders were made (migrations/0004)
);

-- Single-use, short-lived email tokens (stored hashed).
-- purpose: 'login' (magic link) | 'verify' (confirm signup) | 'reset' (password reset)
CREATE TABLE IF NOT EXISTS login_tokens (
  token_hash  TEXT PRIMARY KEY,
  email       TEXT NOT NULL,
  expires_at  INTEGER NOT NULL,
  used        INTEGER NOT NULL DEFAULT 0,
  purpose     TEXT NOT NULL DEFAULT 'login',
  pending_hash TEXT                         -- signup password, applied only when this 'verify' link is clicked
);

-- Server-side sessions referenced by an httpOnly cookie.
CREATE TABLE IF NOT EXISTS sessions (
  id          TEXT PRIMARY KEY,
  customer_id TEXT NOT NULL,
  expires_at  INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_tokens_email     ON login_tokens(email);
CREATE INDEX IF NOT EXISTS idx_sessions_customer ON sessions(customer_id);

-- Saved birth data for the calculators (migrations/0002_birth_profiles.sql).
CREATE TABLE IF NOT EXISTS birth_profiles (
  id          TEXT PRIMARY KEY,
  customer_id TEXT NOT NULL,
  name        TEXT NOT NULL,
  is_self     INTEGER NOT NULL DEFAULT 0, -- the account holder's own chart; at most one
  form        TEXT NOT NULL,              -- BaZi birth form as JSON, see functions/api/_profiles.js
  note        TEXT NOT NULL DEFAULT '',
  folder_id   TEXT,                       -- profile_folders.id (migrations/0003); NULL = no folder (0004)
  created_at  INTEGER NOT NULL,
  updated_at  INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_profiles_folder ON birth_profiles(customer_id, folder_id);
CREATE INDEX IF NOT EXISTS idx_profiles_customer ON birth_profiles(customer_id, updated_at);
CREATE UNIQUE INDEX IF NOT EXISTS idx_profiles_self ON birth_profiles(customer_id) WHERE is_self = 1;

-- Folders for saved birth charts (migrations/0003_profile_folders.sql).
-- kind: 'family' | 'clients' | 'personal' for the three starter folders, NULL
-- for the holder's own; name NULL means "show the starter name in the page's
-- language".
CREATE TABLE IF NOT EXISTS profile_folders (
  id          TEXT PRIMARY KEY,
  customer_id TEXT NOT NULL,
  kind        TEXT,
  name        TEXT,
  position    INTEGER NOT NULL DEFAULT 0,
  created_at  INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_folders_customer ON profile_folders(customer_id, position);
CREATE UNIQUE INDEX IF NOT EXISTS idx_folders_kind ON profile_folders(customer_id, kind) WHERE kind IS NOT NULL;

-- Audience, migration 0006
CREATE TABLE IF NOT EXISTS audience_day (
  day TEXT NOT NULL,
  browser TEXT NOT NULL,
  country TEXT NOT NULL,
  source TEXT NOT NULL,
  site INTEGER NOT NULL DEFAULT 0,
  calculator INTEGER NOT NULL DEFAULT 0,
  cast INTEGER NOT NULL DEFAULT 0,
  calendar INTEGER NOT NULL DEFAULT 0,
  palaces INTEGER NOT NULL DEFAULT 0,
  elements INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (day, browser)
) WITHOUT ROWID;

-- Only the configured, verified portal customer can read the report.
-- The public mailbox is on the site's contact/privacy page. No HTTP route
-- can create or change this setting. Never overwrite a previous assignment.
CREATE TABLE IF NOT EXISTS audience_owner (
  slot INTEGER PRIMARY KEY CHECK(slot=1),
  email TEXT NOT NULL UNIQUE,
  enabled INTEGER NOT NULL DEFAULT 0 CHECK(enabled IN (0,1))
);
INSERT INTO audience_owner(slot,email,enabled)
VALUES(1,'hello@secretsofwisdom.org',1)
ON CONFLICT(slot) DO NOTHING;
-- Aggregate Web Analytics history. No browser IDs, locations, raw URLs or chart links.
CREATE TABLE IF NOT EXISTS web_history (
  day TEXT PRIMARY KEY CHECK(length(day)=10),
  payload TEXT NOT NULL CHECK(json_valid(payload)),
  fetched_at INTEGER NOT NULL,
  from_sec INTEGER NOT NULL,
  until_sec INTEGER NOT NULL
) WITHOUT ROWID;
CREATE TABLE IF NOT EXISTS web_history_sync (
  slot INTEGER PRIMARY KEY CHECK(slot=1),
  last_ok INTEGER,
  last_attempt INTEGER NOT NULL,
  issue TEXT,
  requested_start INTEGER,
  accessible_start INTEGER
);
