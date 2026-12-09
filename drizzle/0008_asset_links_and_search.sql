DROP INDEX assets_hash_unique;
--> statement-breakpoint
CREATE INDEX assets_hash_idx ON assets(hash);
--> statement-breakpoint
CREATE UNIQUE INDEX assets_question_stem_hash_unique ON assets(question_id, hash) WHERE alternative_letter IS NULL;
--> statement-breakpoint
CREATE UNIQUE INDEX assets_question_alternative_hash_unique ON assets(question_id, alternative_letter, hash) WHERE alternative_letter IS NOT NULL;
--> statement-breakpoint
CREATE INDEX assets_question_letter_idx ON assets(question_id, alternative_letter);
--> statement-breakpoint
DROP TRIGGER questions_ai;
--> statement-breakpoint
DROP TRIGGER questions_ad;
--> statement-breakpoint
DROP TRIGGER questions_au;
--> statement-breakpoint
DROP TABLE questions_fts;
--> statement-breakpoint
CREATE VIEW questions_search_content AS SELECT id, replace(replace(replace(replace(replace(replace(replace(replace(replace(replace(statement_text, '₀', '0'), '₁', '1'), '₂', '2'), '₃', '3'), '₄', '4'), '₅', '5'), '₆', '6'), '₇', '7'), '₈', '8'), '₉', '9') AS statement_text FROM questions;
--> statement-breakpoint
CREATE VIRTUAL TABLE questions_fts USING fts5(statement_text, content='questions_search_content', content_rowid='id');
--> statement-breakpoint
INSERT INTO questions_fts(questions_fts) VALUES ('rebuild');
--> statement-breakpoint
CREATE TRIGGER questions_ai AFTER INSERT ON questions BEGIN
  INSERT INTO questions_fts(rowid, statement_text) VALUES (new.id, replace(replace(replace(replace(replace(replace(replace(replace(replace(replace(new.statement_text, '₀', '0'), '₁', '1'), '₂', '2'), '₃', '3'), '₄', '4'), '₅', '5'), '₆', '6'), '₇', '7'), '₈', '8'), '₉', '9'));
END;
--> statement-breakpoint
CREATE TRIGGER questions_ad AFTER DELETE ON questions BEGIN
  INSERT INTO questions_fts(questions_fts,rowid,statement_text) VALUES ('delete', old.id, replace(replace(replace(replace(replace(replace(replace(replace(replace(replace(old.statement_text, '₀', '0'), '₁', '1'), '₂', '2'), '₃', '3'), '₄', '4'), '₅', '5'), '₆', '6'), '₇', '7'), '₈', '8'), '₉', '9'));
END;
--> statement-breakpoint
CREATE TRIGGER questions_au AFTER UPDATE OF statement_text ON questions WHEN old.statement_text IS NOT new.statement_text BEGIN
  INSERT INTO questions_fts(questions_fts,rowid,statement_text) VALUES ('delete', old.id, replace(replace(replace(replace(replace(replace(replace(replace(replace(replace(old.statement_text, '₀', '0'), '₁', '1'), '₂', '2'), '₃', '3'), '₄', '4'), '₅', '5'), '₆', '6'), '₇', '7'), '₈', '8'), '₉', '9'));
  INSERT INTO questions_fts(rowid,statement_text) VALUES (new.id, replace(replace(replace(replace(replace(replace(replace(replace(replace(replace(new.statement_text, '₀', '0'), '₁', '1'), '₂', '2'), '₃', '3'), '₄', '4'), '₅', '5'), '₆', '6'), '₇', '7'), '₈', '8'), '₉', '9'));
END;
