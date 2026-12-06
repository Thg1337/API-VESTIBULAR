import { readdirSync, statSync, unlinkSync } from 'node:fs';
import { resolve } from 'node:path';

const cacheDir = resolve(process.cwd(), 'data', 'cache');
let count = 0;
let bytes = 0;

for (const name of readdirSync(cacheDir)) {
  if (!name.endsWith('.json.gz')) continue;
  const path = resolve(cacheDir, name);
  bytes += statSync(path).size;
  unlinkSync(path);
  count += 1;
}

console.log(`Cache limpo: ${count} arquivo(s) .json.gz, ${bytes} bytes liberados.`);
