import { NextRequest, NextResponse } from 'next/server';
import sharp from 'sharp';
import { artSource, getArtist } from '@/lib/zone/catalog';
import { library } from '@/lib/zone/mediamake';
import { kv } from '@/lib/zone/store';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const SIZE = 800;
const MAX_SOURCE_BYTES = 40 * 1024 * 1024;

/**
 * A track's artwork, as an 800 px WebP. MediaMake hands out a file on a signed link that lasts an
 * hour, and a release cover is a 3000 px master, so the picture is fetched once, made small and
 * kept. Only the artwork of a song on the site is served: the address is the file's SHA-256, which
 * is looked up in the site's own list first. The address never changes for a picture, so browsers
 * and the CDN keep it for good.
 */
export async function GET(_req: NextRequest, { params }: { params: Promise<{ sha: string }> }) {
  const sha = (await params).sha.toLowerCase().replace(/\.webp$/, '');
  if (!/^[a-f0-9]{64}$/.test(sha)) return new NextResponse(null, { status: 404 });
  const send = (bytes: Buffer) => new NextResponse(new Uint8Array(bytes), { headers: { 'Content-Type': 'image/webp', 'Cache-Control': 'public, max-age=31536000, immutable' } });
  try {
    const kept = await kv().get<string>(`art:${sha}`);
    if (kept) return send(Buffer.from(kept, 'base64'));
    const from = await artSource(sha);
    const source = from && (await getArtist(from.artistId))?.source;
    if (!from || !source) return new NextResponse(null, { status: 404 });
    const file = (await library.files(source.connectedBy, source.spaceId, from.ref, ['artwork'])).find(one => one.sha256.toLowerCase() === sha);
    if (!file) return new NextResponse(null, { status: 404 });
    const res = await fetch(file.url, { cache: 'no-store' });
    if (!res.ok || Number(res.headers.get('content-length') ?? 0) > MAX_SOURCE_BYTES) return new NextResponse(null, { status: 502 });
    const small = await sharp(Buffer.from(await res.arrayBuffer())).rotate().resize(SIZE, SIZE, { fit: 'cover' }).webp({ quality: 80 }).toBuffer();
    await kv().set(`art:${sha}`, small.toString('base64'));
    return send(small);
  } catch (error) {
    console.error('[zone] artwork', error);
    return new NextResponse(null, { status: 502, headers: { 'Cache-Control': 'no-store' } });
  }
}
