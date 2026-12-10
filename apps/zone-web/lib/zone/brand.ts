import { createHash } from 'crypto';
import sharp from 'sharp';
import { kv } from './store';
import type { BrandPicture, BrandSlot } from './types';

/**
 * An artist's own pictures: its logo, the favicon of its site, its profile picture and its banner.
 * An admin picks them from a brand folder (a MediaMake brand kit, or any folder of pictures); each
 * is made web-sized here and kept in the site's store under its SHA-256, served at /brand/<id>.
 */
export const BRAND_SLOTS: BrandSlot[] = ['logo', 'favicon', 'profile', 'banner'];

const key = (sha: string) => `brand:${sha}`;
const MAX_KEPT = 900 * 1024;

type Made = { bytes: Buffer; type: string; ext: string; width?: number; height?: number };

const isSvg = (bytes: Buffer) => /<svg[\s>]/i.test(bytes.subarray(0, 4096).toString('utf8'));
const isIco = (bytes: Buffer) => bytes.length > 6 && bytes.readUInt16LE(0) === 0 && bytes.readUInt16LE(2) === 1;

/** The size of an SVG from its viewBox (or width and height), for the header to know its shape. */
function svgSize(text: string) {
  const box = /viewBox\s*=\s*["']\s*[-\d.]+[\s,]+[-\d.]+[\s,]+([\d.]+)[\s,]+([\d.]+)/i.exec(text);
  if (box) return { width: Math.round(Number(box[1])), height: Math.round(Number(box[2])) };
  const w = /<svg[^>]*\swidth\s*=\s*["']([\d.]+)/i.exec(text);
  const h = /<svg[^>]*\sheight\s*=\s*["']([\d.]+)/i.exec(text);
  return w && h ? { width: Math.round(Number(w[1])), height: Math.round(Number(h[1])) } : {};
}

/** An SVG with nothing in it that runs: no scripts, no event handlers, no links out. */
function cleanSvg(text: string) {
  return text
    .replace(/<\?xml[^>]*>/gi, '')
    .replace(/<!DOCTYPE[^>]*>/gi, '')
    .replace(/<script[\s\S]*?<\/script\s*>/gi, '')
    .replace(/<foreignObject[\s\S]*?<\/foreignObject\s*>/gi, '')
    .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/(href\s*=\s*["'])\s*(javascript|https?):[^"']*/gi, '$1#')
    .trim();
}

async function webp(input: sharp.Sharp, quality: number) {
  let bytes = await input.clone().webp({ quality, alphaQuality: 100 }).toBuffer();
  for (let q = quality - 12; bytes.length > MAX_KEPT && q >= 40; q -= 12) bytes = await input.clone().webp({ quality: q }).toBuffer();
  return bytes;
}

async function make(slot: BrandSlot, bytes: Buffer): Promise<Made> {
  if (isSvg(bytes)) {
    const svg = cleanSvg(bytes.toString('utf8'));
    if (slot === 'logo') return { bytes: Buffer.from(svg), type: 'image/svg+xml', ext: 'svg', ...svgSize(svg) };
    bytes = await sharp(Buffer.from(svg), { density: 300 }).png().toBuffer();
  } else if (isIco(bytes)) {
    if (slot !== 'favicon') throw new Error('An .ico file can only be the favicon');
    return { bytes, type: 'image/x-icon', ext: 'ico' };
  }
  const image = sharp(bytes, { limitInputPixels: 80_000_000 }).rotate();
  const meta = await image.metadata();
  if (!meta.width || !meta.height) throw new Error('That file is not a picture this site can read');
  switch (slot) {
    case 'favicon': {
      const png = await image.resize(192, 192, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();
      return { bytes: png, type: 'image/png', ext: 'png', width: 192, height: 192 };
    }
    case 'profile': {
      const out = await webp(image.resize(512, 512, { fit: 'cover' }), 86);
      return { bytes: out, type: 'image/webp', ext: 'webp', width: 512, height: 512 };
    }
    case 'logo': {
      const fitted = image.resize(640, 640, { fit: 'inside', withoutEnlargement: true });
      const out = await webp(fitted, 92);
      const size = await sharp(out).metadata();
      return { bytes: out, type: 'image/webp', ext: 'webp', width: size.width, height: size.height };
    }
    case 'banner': {
      const fitted = image.resize(2048, 1152, { fit: 'inside', withoutEnlargement: true });
      const out = await webp(fitted, 82);
      const size = await sharp(out).metadata();
      return { bytes: out, type: 'image/webp', ext: 'webp', width: size.width, height: size.height };
    }
  }
}

/** Makes a picture web-sized for its place and keeps it. Returns what the artist records. */
export async function keepBrandPicture(slot: BrandSlot, bytes: Buffer, name: string): Promise<BrandPicture> {
  const made = await make(slot, bytes);
  if (made.bytes.length > MAX_KEPT) throw new Error('That picture is still too large after shrinking it');
  const sha = createHash('sha256').update(made.bytes).digest('hex');
  await kv().set(key(sha), { type: made.type, data: made.bytes.toString('base64') });
  return { id: `${sha}.${made.ext}`, name: name.slice(0, 200), ...(made.width && made.height && { width: made.width, height: made.height }) };
}

export async function readBrandPicture(sha: string) {
  const kept = await kv().get<{ type: string; data: string }>(key(sha));
  return kept ? { type: kept.type, bytes: Buffer.from(kept.data, 'base64') } : null;
}

/** Deletes kept pictures that no artist uses any more. */
export async function forgetBrandPictures(ids: string[], stillUsed: Set<string>) {
  for (const id of ids) if (!stillUsed.has(id)) await kv().del(key(id.split('.')[0]));
}

/** Where the site serves a kept picture. */
export const brandUrl = (picture?: BrandPicture) => (picture ? `/brand/${picture.id}` : undefined);
