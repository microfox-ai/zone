import { NextRequest, NextResponse } from 'next/server';
import { beginSignIn } from '@/lib/zone/mediamake';
import { callbackUri, siteOrigin } from '@/lib/zone/origin';

export const dynamic = 'force-dynamic';

/** "Continue with MediaMake": sends the admin to MediaMake's consent page. */
export async function GET(req: NextRequest) {
  try {
    const { url, state, verifier } = await beginSignIn(callbackUri(req));
    const res = NextResponse.redirect(url);
    res.cookies.set('zone_oauth', JSON.stringify({ state, verifier }), { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', maxAge: 15 * 60, path: '/admin/auth' });
    return res;
  } catch (error) {
    console.error('[zone] sign-in start', error);
    return NextResponse.redirect(`${siteOrigin(req)}/admin/sign-in?error=unreachable`);
  }
}
