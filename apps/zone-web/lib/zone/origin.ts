import type { NextRequest } from 'next/server';

/** This site's public address: `ZONE_PUBLIC_URL` when set, else what the request came to. */
export function siteOrigin(req: NextRequest) {
  if (process.env.ZONE_PUBLIC_URL) return process.env.ZONE_PUBLIC_URL.replace(/\/+$/, '');
  const host = req.headers.get('x-forwarded-host') ?? req.headers.get('host') ?? req.nextUrl.host;
  const proto = req.headers.get('x-forwarded-proto')?.split(',')[0] ?? (/^(localhost|127\.0\.0\.1)(:|$)/.test(host) ? 'http' : 'https');
  return `${proto}://${host}`;
}

export const callbackUri = (req: NextRequest) => `${siteOrigin(req)}/admin/auth/callback`;
