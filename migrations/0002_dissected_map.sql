-- The map layout: the thread's conversations as dots, plus the arguments picked from it (JSON, see mapOf in worker/dissect.js).
-- NULL = tried, but nothing passed the checks. The old carousel's slides column stays, unused, so a rollback still works.
ALTER TABLE dissected ADD COLUMN map TEXT;
