import { NextRequest, NextResponse } from 'next/server';
import { readBrandPicture } from '@/lib/zone/brand';

export const dynamic = 'force-dynamic';

/**
 * An artist's logo, favicon, profile picture or banner, as an admin uploaded it from a brand folder
 * (`lib/zone/brand.ts`). The address is the file's SHA-256, so it never changes and is kept for good.
 * An SVG is served under a policy that lets nothing in it run, even when opened on its own.
 */
export async function GET(_req: NextRequest, { params }: { params: Promise<{ file: string }> }) {
  const match = /^([a-f0-9]{64})\.(svg|webp|png|ico)$/.exec((await params).file.toLowerCase());
  if (!match) return new NextResponse(null, { status: 404 });
  try {
    const picture = await readBrandPicture(match[1]);
    if (!picture) return new NextResponse(null, { status: 404 });
    return new NextResponse(new Uint8Array(picture.bytes), {
      headers: {
        'Content-Type': picture.type,
        'Cache-Control': 'public, max-age=31536000, immutable',
        'X-Content-Type-Options': 'nosniff',
        'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; img-src data:; sandbox",
      },
    });
  } catch (error) {
    console.error('[zone] brand picture', error);
    return new NextResponse(null, { status: 502, headers: { 'Cache-Control': 'no-store' } });
  }
}
