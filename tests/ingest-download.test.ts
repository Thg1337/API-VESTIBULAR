import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { createServer } from 'node:http';
import type { ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { downloadPdf } from '../src/ingest/ingest.js';

const PDF_BYTES = Buffer.from(
  '%PDF-1.7\n% fixture sintética de gabarito\n1 0 obj\n<< /Type /Catalog >>\nendobj\n%%EOF\n',
  'utf8',
);

interface TestServer {
  url: string;
  userAgents: Array<string | undefined>;
  close: () => Promise<void>;
}

async function startServer(handler: (response: ServerResponse) => void): Promise<TestServer> {
  const userAgents: Array<string | undefined> = [];
  const server = createServer((request, response) => {
    userAgents.push(request.headers['user-agent']);
    handler(response);
  });
  await new Promise<void>((resolveListen, rejectListen) => {
    server.once('error', rejectListen);
    server.listen(0, '127.0.0.1', () => resolveListen());
  });
  const { port } = server.address() as AddressInfo;
  return {
    url: `http://127.0.0.1:${port}`,
    userAgents,
    close: () =>
      new Promise<void>((resolveClose, rejectClose) => {
        server.close((error) => (error ? rejectClose(error) : resolveClose()));
        server.closeAllConnections();
      }),
  };
}

describe('downloadPdf', () => {
  it('grava o PDF byte a byte a partir de um servidor local', async () => {
    const server = await startServer((response) => {
      response.writeHead(200, { 'Content-Type': 'application/pdf' });
      response.end(PDF_BYTES);
    });
    const directory = mkdtempSync(join(tmpdir(), 'enem-ingest-download-'));
    const destination = join(directory, 'gabarito.pdf');
    try {
      await downloadPdf(`${server.url}/gabarito.pdf`, destination);

      expect(readFileSync(destination)).toEqual(PDF_BYTES);
      expect(server.userAgents[0]).toContain('api-vestibular');
    } finally {
      await server.close();
      rmSync(directory, { recursive: true, force: true });
    }
  });

  it('rejeita com a mensagem de HTTP quando o servidor responde 500', async () => {
    const server = await startServer((response) => {
      response.writeHead(500, { 'Content-Type': 'text/plain' });
      response.end('falha simulada');
    });
    const directory = mkdtempSync(join(tmpdir(), 'enem-ingest-download-'));
    const destination = join(directory, 'gabarito.pdf');
    try {
      await expect(downloadPdf(`${server.url}/gabarito.pdf`, destination)).rejects.toThrow(
        /HTTP 500/,
      );
      expect(existsSync(destination)).toBe(false);
    } finally {
      await server.close();
      rmSync(directory, { recursive: true, force: true });
    }
  });

  it('não usa PowerShell, spawnSync nem VACUUM na ingestão', () => {
    const source = readFileSync(resolve(process.cwd(), 'src', 'ingest', 'ingest.ts'), 'utf8');

    expect(source).not.toContain('powershell');
    expect(source).not.toContain('spawnSync');
    expect(source).not.toContain('VACUUM');
  });
});
