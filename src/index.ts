import { resolve } from 'node:path';
import { serve } from '@hono/node-server';
import { getConnInfo } from '@hono/node-server/conninfo';
import { compress } from 'hono/compress';
import { Hono } from 'hono';
import Database from 'better-sqlite3';
import { createApp } from './api/app.js';

const dbPath = process.env.DB_PATH
  ? resolve(process.cwd(), process.env.DB_PATH)
  : resolve(process.cwd(), 'data', 'enem.db');
const db = new Database(dbPath);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

const app = createApp(db, (context) => getConnInfo(context).remote.address);
const serverApp = new Hono();
serverApp.use(compress());
serverApp.route('/', app);
const port = Number(process.env.PORT ?? '3000');

serve({ fetch: serverApp.fetch, port }, (info) => {
  console.log(`API ENEM aberta em http://localhost:${info.port}`);
});
