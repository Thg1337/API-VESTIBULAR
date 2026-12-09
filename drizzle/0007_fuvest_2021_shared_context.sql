-- Contexto compartilhado (texto, imagem ou tabela) entre questoes de uma mesma prova.
-- A criacao usa IF NOT EXISTS para que a migration possa ser reaplicada com seguranca;
-- o runner do Drizzle tambem registra a versao em __drizzle_migrations.
CREATE TABLE IF NOT EXISTS `shared_contexts` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`exam_id` integer NOT NULL,
	`slug` text NOT NULL,
	`kind` text DEFAULT 'texto' NOT NULL,
	`title` text,
	`statement_html` text NOT NULL,
	`statement_text` text NOT NULL,
	`number_start` integer NOT NULL,
	`number_end` integer NOT NULL,
	FOREIGN KEY (`exam_id`) REFERENCES `exams`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "shared_contexts_kind_check" CHECK("shared_contexts"."kind" in ('texto', 'imagem', 'tabela', 'misto')),
	CONSTRAINT "shared_contexts_numbers_check" CHECK("shared_contexts"."number_start" <= "shared_contexts"."number_end")
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS `shared_contexts_exam_slug_unique` ON `shared_contexts` (`exam_id`,`slug`);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `shared_contexts_exam_numbers_idx` ON `shared_contexts` (`exam_id`,`number_start`,`number_end`);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `question_shared_contexts` (
	`question_id` integer NOT NULL,
	`context_id` integer NOT NULL,
	`role` text DEFAULT 'dependent' NOT NULL,
	PRIMARY KEY(`question_id`, `context_id`),
	FOREIGN KEY (`question_id`) REFERENCES `questions`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`context_id`) REFERENCES `shared_contexts`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "question_shared_contexts_role_check" CHECK("question_shared_contexts"."role" in ('holder', 'dependent'))
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `question_shared_contexts_context_idx` ON `question_shared_contexts` (`context_id`);
