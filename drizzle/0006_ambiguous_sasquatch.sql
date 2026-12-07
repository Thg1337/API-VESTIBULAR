-- Assets de alternativa visual precisam preservar a letra (A-E) da alternativa.
-- SQLite não permite adicionar CHECK via ALTER TABLE; recriar somente assets.
PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_assets` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`question_id` integer NOT NULL,
	`url` text NOT NULL,
	`hash` text NOT NULL,
	`alt_text` text,
	`alternative_letter` text,
	`width` integer NOT NULL,
	`height` integer NOT NULL,
	`bytes` integer NOT NULL,
	`original_bytes` integer DEFAULT 0 NOT NULL,
	FOREIGN KEY (`question_id`) REFERENCES `questions`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "assets_alternative_letter_check" CHECK("__new_assets"."alternative_letter" is null or "__new_assets"."alternative_letter" in ('A', 'B', 'C', 'D', 'E'))
);--> statement-breakpoint
INSERT INTO `__new_assets`("id", "question_id", "url", "hash", "alt_text", "alternative_letter", "width", "height", "bytes", "original_bytes") SELECT "id", "question_id", "url", "hash", "alt_text", NULL, "width", "height", "bytes", "original_bytes" FROM `assets`;--> statement-breakpoint
DROP TABLE `assets`;--> statement-breakpoint
ALTER TABLE `__new_assets` RENAME TO `assets`;--> statement-breakpoint
CREATE UNIQUE INDEX `assets_hash_unique` ON `assets` (`hash`);--> statement-breakpoint
PRAGMA foreign_keys=ON;
