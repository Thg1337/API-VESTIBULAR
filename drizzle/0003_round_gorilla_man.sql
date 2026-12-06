CREATE TABLE `institutions` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`slug` text NOT NULL,
	`name` text NOT NULL,
	`publish` integer DEFAULT 0 NOT NULL,
	`license_status` text DEFAULT 'incerto' NOT NULL,
	`license_notes` text,
	`source_site` text,
	CONSTRAINT "institutions_license_status_check" CHECK("institutions"."license_status" in ('permitido', 'proibido', 'incerto'))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `institutions_slug_unique` ON `institutions` (`slug`);--> statement-breakpoint
CREATE TABLE `source_documents` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`institution_id` integer NOT NULL,
	`exam_id` integer,
	`url` text NOT NULL,
	`sha256` text NOT NULL,
	`pages` integer,
	`kind` text NOT NULL,
	`fetched_at` text NOT NULL,
	FOREIGN KEY (`institution_id`) REFERENCES `institutions`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`exam_id`) REFERENCES `exams`(`id`) ON UPDATE no action ON DELETE set null,
	CONSTRAINT "source_documents_kind_check" CHECK("source_documents"."kind" in ('prova', 'gabarito'))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `source_documents_sha256_unique` ON `source_documents` (`sha256`);--> statement-breakpoint
ALTER TABLE `exams` ADD `institution_id` integer REFERENCES institutions(id);--> statement-breakpoint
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
	CONSTRAINT "questions_area_check" CHECK("__new_questions"."area" in ('linguagens', 'humanas', 'natureza', 'matematica')),
	CONSTRAINT "questions_question_type_check" CHECK("__new_questions"."question_type" in ('multipla_escolha', 'discursiva')),
	CONSTRAINT "questions_review_status_check" CHECK("__new_questions"."review_status" in ('pendente', 'revisar', 'ok'))
);
--> statement-breakpoint
INSERT INTO `__new_questions`("id", "external_id", "source", "exam_id", "number", "area", "subject", "topic", "language", "language_key", "statement_html", "statement_text", "answer", "status", "has_image", "answer_verified") SELECT "id", "external_id", "source", "exam_id", "number", "area", "subject", "topic", "language", "language_key", "statement_html", "statement_text", "answer", "status", "has_image", "answer_verified" FROM `questions`;--> statement-breakpoint
DROP TABLE `questions`;--> statement-breakpoint
ALTER TABLE `__new_questions` RENAME TO `questions`;--> statement-breakpoint
PRAGMA foreign_keys=ON;--> statement-breakpoint
CREATE UNIQUE INDEX `questions_source_external_unique` ON `questions` (`source`,`external_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `questions_exam_number_language_unique` ON `questions` (`exam_id`,`number`,`language_key`);--> statement-breakpoint
CREATE INDEX `questions_exam_number_idx` ON `questions` (`exam_id`,`number`);--> statement-breakpoint
CREATE INDEX `questions_area_subject_idx` ON `questions` (`area`,`subject`);