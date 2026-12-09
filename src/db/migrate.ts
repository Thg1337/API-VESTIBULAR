import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';

const dbPath = process.env.DB_PATH
  ? resolve(process.cwd(), process.env.DB_PATH)
  : resolve(process.cwd(), 'data', 'enem.db');
mkdirSync(dirname(dbPath), { recursive: true });

const sqlite = new Database(dbPath);
sqlite.pragma('journal_mode = WAL');
sqlite.pragma('foreign_keys = ON');
sqlite.pragma('busy_timeout = 30000');

const db = drizzle(sqlite);
migrate(db, { migrationsFolder: resolve(process.cwd(), 'drizzle') });

const rows = sqlite
  .prepare("select name from sqlite_master where type = 'table' and name not like 'sqlite_%' order by name")
  .all() as Array<{ name: string }>;

console.log(`Migrações aplicadas: ${dbPath}`);
console.log(`Tabelas: ${rows.map((row) => row.name).join(', ')}`);

sqlite.close();
