-- One AI teardown per HN story, written once and never redone.
-- slides is a JSON array; an empty array marks a thread that was tried but produced nothing (never retried).
CREATE TABLE dissected (
  id INTEGER PRIMARY KEY,        -- HN story id
  title TEXT NOT NULL,
  url TEXT,
  points INTEGER NOT NULL,       -- counts when the teardown was written
  comments INTEGER NOT NULL,
  slides TEXT NOT NULL,
  model TEXT NOT NULL,
  created_at INTEGER NOT NULL    -- unix seconds; feed order
);
CREATE INDEX dissected_created ON dissected (created_at);
