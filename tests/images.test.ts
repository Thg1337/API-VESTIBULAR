import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import { assetKey, processImage } from '../src/images/pipeline.js';

describe('pipeline de imagens (fixture sintética)', () => {
  it('converte para WebP com largura máxima de 1200 e hash SHA-256', async () => {
    const png = await sharp({
      create: { width: 2000, height: 1000, channels: 3, background: '#ffffff' },
    })
      .png()
      .toBuffer();

    const image = await processImage(png, 'https://example.test/sintetica.png', 'alt sintético');

    expect(image.hash).toMatch(/^[a-f0-9]{64}$/);
    expect(image.bytes).toBeGreaterThan(0);
    expect(image.altText).toBe('alt sintético');
    const metadata = await sharp(image.webp).metadata();
    expect(metadata.format).toBe('webp');
    expect(metadata.width).toBe(1200);
    expect(metadata.height).toBe(600);
    expect(assetKey(image.hash)).toBe(`${image.hash.slice(0, 2)}/${image.hash.slice(2)}.webp`);
  });
});
