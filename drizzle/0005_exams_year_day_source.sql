-- Uma mesma banca e o ENEM podem publicar provas no mesmo ano e dia (ex.: 2009, dia 1).
-- A chave única precisa incluir a fonte para não colidir.
DROP INDEX `exams_year_day_unique`;--> statement-breakpoint
CREATE UNIQUE INDEX `exams_year_day_source_unique` ON `exams` (`year`,`day`,`source`);
