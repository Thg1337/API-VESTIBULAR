CREATE TABLE `alternatives` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`question_id` integer NOT NULL,
	`letter` text NOT NULL,
	`text` text NOT NULL,
	`is_correct` integer NOT NULL,
	FOREIGN KEY (`question_id`) REFERENCES `questions`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "alternatives_letter_check" CHECK("alternatives"."letter" in ('A', 'B', 'C', 'D', 'E')),
	CONSTRAINT "alternatives_is_correct_check" CHECK("alternatives"."is_correct" in (0, 1))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `alternatives_question_letter_unique` ON `alternatives` (`question_id`,`letter`);--> statement-breakpoint
CREATE TABLE `assets` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`question_id` integer NOT NULL,
	`url` text NOT NULL,
	`hash` text NOT NULL,
	`alt_text` text,
	`width` integer NOT NULL,
	`height` integer NOT NULL,
	`bytes` integer NOT NULL,
	FOREIGN KEY (`question_id`) REFERENCES `questions`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `assets_hash_unique` ON `assets` (`hash`);--> statement-breakpoint
CREATE TABLE `exams` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`year` integer NOT NULL,
	`day` integer,
	`source` text DEFAULT 'enem.dev' NOT NULL,
	`source_url` text
);
--> statement-breakpoint
CREATE UNIQUE INDEX `exams_year_day_unique` ON `exams` (`year`,`day`);--> statement-breakpoint
CREATE INDEX `exams_year_idx` ON `exams` (`year`);--> statement-breakpoint
CREATE TABLE `ingest_state` (
	`key` text PRIMARY KEY NOT NULL,
	`value` text,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `questions` (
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
	FOREIGN KEY (`exam_id`) REFERENCES `exams`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "questions_answer_check" CHECK("questions"."answer" is null or "questions"."answer" in ('A', 'B', 'C', 'D', 'E')),
	CONSTRAINT "questions_status_check" CHECK("questions"."status" in ('ok', 'anulada')),
	CONSTRAINT "questions_area_check" CHECK("questions"."area" in ('linguagens', 'humanas', 'natureza', 'matematica'))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `questions_source_external_unique` ON `questions` (`source`,`external_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `questions_exam_number_language_unique` ON `questions` (`exam_id`,`number`,`language_key`);--> statement-breakpoint
CREATE INDEX `questions_exam_number_idx` ON `questions` (`exam_id`,`number`);--> statement-breakpoint
CREATE INDEX `questions_area_subject_idx` ON `questions` (`area`,`subject`);