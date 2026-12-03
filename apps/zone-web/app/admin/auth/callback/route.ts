import { NextRequest, NextResponse } from 'next/server';
import { cleanEmail, noteRootAdmin, roleOf } from '@/lib/zone/admins';
import { finishSignIn, getConnection, saveConnection, whoIs } from '@/lib/zone/mediamake';
import { callbackUri, siteOrigin } from '@/lib/zone/origin';
import { startSession } from '@/lib/zone/session';

export const dynamic = 'force-dynamic';

/**
 * MediaMake sends the admin back here with a code. It is traded for tokens, MediaMake says whose
 * they are, and only an address on the team list gets a session. Anyone else's tokens are dropped.
 */
export async function GET(req: NextRequest) {
  const back = (error?: string) => {
    const res = NextResponse.redirect(`${siteOrigin(req)}${error ? `/admin/sign-in?error=${error}` : '/admin'}`);
    res.cookies.delete({ name: 'zone_oauth', path: '/admin/auth' });
    return res;
  };
  const params = req.nextUrl.searchParams;
  let pending: { state?: string; verifier?: string } = {};
  try {
    pending = JSON.parse(req.cookies.get('zone_oauth')?.value ?? '{}');
  } catch {}
  if (params.get('error')) return back(params.get('error') === 'access_denied' ? 'cancelled' : 'failed');
  const code = params.get('code');
  if (!code || !pending.state || !pending.verifier || params.get('state') !== pending.state) return back('expired');
  try {
    const redirectUri = callbackUri(req);
    const tokens = await finishSignIn(redirectUri, code, pending.verifier);
    const account = await whoIs(tokens.accessToken);
    const email = cleanEmail(account.email);
    if (!email) return back('no-email');
    if (!(await roleOf(email))) return back('not-invited');
    await noteRootAdmin(email);
    // an API key the admin pasted earlier stays their connection: it does not run out
    const current = await getConnection(email);
    if (current?.kind !== 'apikey') await saveConnection({ email, clientId: account.clientId, name: account.name, tier: account.tier, kind: 'oauth', ...tokens, redirectUri, connectedAt: new Date().toISOString() });
    await startSession(email, account.name);
    return back();
  } catch (error) {
    console.error('[zone] sign-in callback', error);
    return back('failed');
  }
}
