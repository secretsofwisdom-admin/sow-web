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
