-- A host can put a table away. Nothing is deleted: the log, the reviews and the export stay as they were.
ALTER TABLE game ADD COLUMN archived_at TEXT;
