CREATE TABLE IF NOT EXISTS leads (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  created_at   TEXT    NOT NULL DEFAULT (datetime('now')),
  name         TEXT    NOT NULL,
  company      TEXT,
  phone        TEXT    NOT NULL,
  email        TEXT,
  town         TEXT,
  job_type     TEXT,
  services     TEXT,
  timeline     TEXT,
  details      TEXT,
  contact_pref TEXT,
  emergency    INTEGER NOT NULL DEFAULT 0,
  status       TEXT    NOT NULL DEFAULT 'new',
  notes        TEXT    NOT NULL DEFAULT '',
  source       TEXT,
  ip           TEXT
);
CREATE INDEX IF NOT EXISTS idx_leads_created ON leads(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_leads_status ON leads(status);
