import { resolve } from 'node:path';
import Database from 'better-sqlite3';
import { runImagePipeline } from '../src/images/pipeline.js';
import { createStorageFromEnv } from '../src/images/storage.js';

const confirm = process.argv.includes('--confirm');
const db = new Database(resolve(process.cwd(), 'data', 'enem.db'));
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');
db.pragma('busy_timeout = 10000');

const storage = createStorageFromEnv();
const report = await runImagePipeline(
  db,
  storage,
  confirm,
  resolve(process.cwd(), 'reports'),
  Number(process.env.IMAGES_LIMIT ?? '0'),
);
db.close();

console.log(
  `modo=${report.dryRun ? 'dry-run' : 'confirm'} destino=${storage.kind} ` +
    `questoes_com_imagem=${report.originals} imagens=${report.images} ` +
    `bytes_webp=${report.bytes} enviados=${report.uploaded} reaproveitados=${report.reused} ` +
    `falhas=${report.failures.length}`,
);
