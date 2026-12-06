PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_questions` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`external_id` text NOT NULL,
	`source` text DEFAULT 'enem.dev' NOT NULL,
	`exam_id` integer NOT NULL,
	`number` integer NOT NULL,
	`area` text NOT NULL,
	`subject` text,
	`topic` text,
	`language` text,
	`language_key` text DEFAULT '' NOT NULL,
	`statement_html` text NOT NULL,
	`statement_text` text NOT NULL,
	`answer` text,
	`status` text DEFAULT 'ok' NOT NULL,
	`has_image` integer DEFAULT 0 NOT NULL,
	`answer_verified` integer DEFAULT 0 NOT NULL,
	`phase` text,
	`question_type` text DEFAULT 'multipla_escolha' NOT NULL,
	`source_document_id` integer,
	`extraction_confidence` real,
	`review_status` text DEFAULT 'pendente' NOT NULL,
	FOREIGN KEY (`exam_id`) REFERENCES `exams`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "questions_answer_check" CHECK("__new_questions"."answer" is null or "__new_questions"."answer" in ('A', 'B', 'C', 'D', 'E')),
	CONSTRAINT "questions_status_check" CHECK("__new_questions"."status" in ('ok', 'anulada')),
	CONSTRAINT "questions_area_check" CHECK("__new_questions"."area" in ('linguagens', 'humanas', 'natureza', 'matematica', 'indefinida')),
	CONSTRAINT "questions_question_type_check" CHECK("__new_questions"."question_type" in ('multipla_escolha', 'discursiva')),
	CONSTRAINT "questions_review_status_check" CHECK("__new_questions"."review_status" in ('pendente', 'revisar', 'ok'))
);--> statement-breakpoint
INSERT INTO `__new_questions` SELECT * FROM `questions`;--> statement-breakpoint
DROP TABLE `questions`;--> statement-breakpoint
ALTER TABLE `__new_questions` RENAME TO `questions`;--> statement-breakpoint
CREATE UNIQUE INDEX `questions_source_external_unique` ON `questions` (`source`,`external_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `questions_exam_number_language_unique` ON `questions` (`exam_id`,`number`,`language_key`);--> statement-breakpoint
CREATE INDEX `questions_exam_number_idx` ON `questions` (`exam_id`,`number`);--> statement-breakpoint
CREATE INDEX `questions_area_subject_idx` ON `questions` (`area`,`subject`);--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS questions_ai AFTER INSERT ON questions BEGIN
  INSERT INTO questions_fts(rowid, statement_text) VALUES (new.id, new.statement_text);
END;--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS questions_ad AFTER DELETE ON questions BEGIN
  INSERT INTO questions_fts(questions_fts, rowid, statement_text) VALUES ('delete', old.id, old.statement_text);
END;--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS questions_au AFTER UPDATE ON questions BEGIN
  INSERT INTO questions_fts(questions_fts, rowid, statement_text) VALUES ('delete', old.id, old.statement_text);
  INSERT INTO questions_fts(rowid, statement_text) VALUES (new.id, new.statement_text);
END;--> statement-breakpoint
PRAGMA foreign_keys=ON;
