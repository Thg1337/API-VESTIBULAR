import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // data/tmp guarda PDFs, backups e clones temporários de outros repositórios.
    exclude: ['**/node_modules/**', '**/dist/**', '**/dist-static/**', 'data/tmp/**'],
  },
});
