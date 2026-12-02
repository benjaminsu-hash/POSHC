-- Editable website content. A row replaces the text of one section of the site (the original text
-- stays in the site files, so deleting a row = "back to the original").
CREATE TABLE content_sections (
  key        TEXT PRIMARY KEY,
  html       TEXT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_by TEXT,
  updated_by_name TEXT
);

-- Every save and every "back to original" is kept so a section can be restored.
CREATE TABLE content_versions (
  id       UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  key      TEXT NOT NULL,
  html     TEXT,
  action   TEXT NOT NULL CHECK (action IN ('save', 'revert')),
  saved_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  saved_by TEXT,
  saved_by_name TEXT
);

CREATE INDEX content_versions_key_idx ON content_versions (key, saved_at DESC);
