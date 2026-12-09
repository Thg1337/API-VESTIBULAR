CREATE TABLE simulado_exclusions (
  question_id INTEGER PRIMARY KEY REFERENCES questions(id) ON DELETE CASCADE,
  reason TEXT NOT NULL,
  source_url TEXT NOT NULL
);
--> statement-breakpoint
INSERT INTO assets (question_id, url, hash, alt_text, width, height, bytes, original_bytes, alternative_letter)
SELECT a.question_id, s.url, s.hash, s.alt_text, s.width, s.height, s.bytes, s.original_bytes, a.letter
FROM alternatives a
JOIN assets s ON s.id = (SELECT min(existing.id) FROM assets existing WHERE existing.url = a.text)
WHERE a.text LIKE '/assets/%.webp'
ON CONFLICT DO NOTHING;
