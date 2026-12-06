import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3';

export interface Storage {
  readonly kind: 'local' | 's3';
  put(key: string, bytes: Buffer): Promise<string>;
}

class LocalStorage implements Storage {
  readonly kind = 'local' as const;
  private readonly directory: string;
  private readonly baseUrl: string;

  constructor(directory: string, baseUrl: string) {
    this.directory = resolve(directory);
    this.baseUrl = baseUrl.replace(/\/$/, '');
  }

  async put(key: string, bytes: Buffer): Promise<string> {
    const destination = join(this.directory, key);
    mkdirSync(dirname(destination), { recursive: true });
    writeFileSync(destination, bytes);
    return `${this.baseUrl}/${key}`;
  }
}

class S3Storage implements Storage {
  readonly kind = 's3' as const;
  private readonly client: S3Client;
  private readonly bucket: string;
  private readonly publicBaseUrl: string;

  constructor(client: S3Client, bucket: string, publicBaseUrl: string) {
    this.client = client;
    this.bucket = bucket;
    this.publicBaseUrl = publicBaseUrl.replace(/\/$/, '');
  }

  async put(key: string, bytes: Buffer): Promise<string> {
    await this.client.send(
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: key,
        Body: bytes,
        ContentType: 'image/webp',
      }),
    );
    return `${this.publicBaseUrl}/${key}`;
  }
}

function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Variável obrigatória ausente: ${name}`);
  return value;
}

export function createStorageFromEnv(): Storage {
  const driver = process.env.STORAGE_DRIVER ?? 'local';
  const baseUrl = process.env.PUBLIC_ASSET_BASE_URL ?? '/assets';

  if (driver === 'local') {
    return new LocalStorage(process.env.LOCAL_ASSETS_DIR ?? 'data/assets', baseUrl);
  }
  if (driver === 's3') {
    const endpoint = required('S3_ENDPOINT');
    const client = new S3Client({
      endpoint,
      region: process.env.S3_REGION ?? 'auto',
      forcePathStyle: true,
      credentials: {
        accessKeyId: required('S3_ACCESS_KEY_ID'),
        secretAccessKey: required('S3_SECRET_ACCESS_KEY'),
      },
    });
    return new S3Storage(client, required('S3_BUCKET'), baseUrl || endpoint);
  }
  throw new Error(`STORAGE_DRIVER inválido: ${driver} (use local ou s3)`);
}
