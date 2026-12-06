CREATE VIRTUAL TABLE IF NOT EXISTS questions_fts USING fts5(
  statement_text,
  content = 'questions',
  content_rowid = 'id'
);--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS questions_ai AFTER INSERT ON questions BEGIN
  INSERT INTO questions_fts(rowid, statement_text) VALUES (new.id, new.statement_text);
END;--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS questions_ad AFTER DELETE ON questions BEGIN
  INSERT INTO questions_fts(questions_fts, rowid, statement_text) VALUES ('delete', old.id, old.statement_text);
END;--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS questions_au AFTER UPDATE ON questions BEGIN
  INSERT INTO questions_fts(questions_fts, rowid, statement_text) VALUES ('delete', old.id, old.statement_text);
  INSERT INTO questions_fts(rowid, statement_text) VALUES (new.id, new.statement_text);
END;
