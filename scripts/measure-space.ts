import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';

// No Windows, o GNU du vem com o Git for Windows; DU_BIN permite sobrescrever.
const du = process.env.DU_BIN ?? 'D:\\Program Files\\Git\\usr\\bin\\du.exe';

for (const target of ['.', 'node_modules', 'data']) {
  const result = spawnSync(du, ['-sh', target], { cwd: resolve(process.cwd()), encoding: 'utf8' });
  if (result.status !== 0) {
    console.error(`${target}: ${result.stderr.trim() || `du falhou (status ${String(result.status)})`}`);
    process.exitCode = 1;
    continue;
  }
  process.stdout.write(result.stdout);
}
