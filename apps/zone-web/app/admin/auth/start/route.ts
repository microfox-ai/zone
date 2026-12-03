import { NextRequest, NextResponse } from 'next/server';
import { beginSignIn, MediaMakeError } from '@/lib/zone/mediamake';
import { callbackUri, siteOrigin } from '@/lib/zone/origin';
import { NoStoreError, storeIsDurable } from '@/lib/zone/store';

export const dynamic = 'force-dynamic';

/** "Continue with MediaMake": sends the admin to MediaMake's consent page. */
export async function GET(req: NextRequest) {
  // a sign-in is kept between requests: with nowhere to keep it, say so before sending anyone away
  if (!storeIsDurable()) {
    console.error('[zone] sign-in start', new NoStoreError().message);
    return NextResponse.redirect(`${siteOrigin(req)}/admin/sign-in?error=no-store`);
  }
  try {
    const { url, state, verifier } = await beginSignIn(callbackUri(req));
    const res = NextResponse.redirect(url);
    res.cookies.set('zone_oauth', JSON.stringify({ state, verifier }), { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', maxAge: 15 * 60, path: '/admin/auth' });
    return res;
  } catch (error) {
    console.error('[zone] sign-in start', error);
    // MediaMake answering with a refusal, MediaMake not answering, and this site's own database failing are three different things to fix
    const reason = !(error instanceof MediaMakeError) ? 'store-failed' : error.status === 503 ? 'unreachable' : 'refused';
    return NextResponse.redirect(`${siteOrigin(req)}/admin/sign-in?error=${reason}`);
  }
}
