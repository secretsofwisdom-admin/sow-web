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
