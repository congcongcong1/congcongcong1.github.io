import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import sharp from 'sharp';

const quality = 82;
const images = new Map<string, ReturnType<typeof prepare>>();

// Keep public originals for full-size viewing. Only local shelf files get derivatives.
async function prepare(src: string) {
  if (!/^\/shelf\/[^/]+\.(?:jpe?g|png|webp)$/i.test(src)) return;
  const path = join('public', src);
  const { width, height } = await sharp(path).metadata();
  if (width <= 640) return;
  const hash = createHash('sha256').update(readFileSync(path)).update(`webp-${quality}`).digest('hex').slice(0, 12);
  const variants = [...new Set([640, 960, 1600].map(w => Math.min(w, width)))].map(w => {
    const file = `${basename(src)}-${hash}-${w}`;
    return { file, path, width: w, quality, url: `/shelf/previews/${file}.webp` };
  });
  return { width, height, variants, srcset: variants.map(v => `${v.url} ${v.width}w`).join(', ') };
}

export function shelfImage(src: string) {
  if (!images.has(src)) images.set(src, prepare(src));
  return images.get(src)!;
}
