import { createHash, timingSafeEqual } from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { syncAll } from '@/lib/zone/catalog';

export const dynamic = 'force-dynamic';
// every artist in turn: a first sync of a large library reads each song once
export const maxDuration = 300;

const digest = (text: string) => createHash('sha256').update(text).digest();

/**
 * The daily sync: every artist's songs are read again from its MediaMake library, as the Sync button
 * does for one. Vercel calls this on the schedule in `vercel.json` and sends `CRON_SECRET` as a
 * bearer token; nobody else can start it, and with no `CRON_SECRET` set it does not run at all.
 */
export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return NextResponse.json({ error: 'The daily sync is off: CRON_SECRET is not set' }, { status: 503 });
  const sent = req.headers.get('authorization') ?? '';
  if (!timingSafeEqual(digest(sent), digest(`Bearer ${secret}`))) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const run = await syncAll();
  return NextResponse.json(run, { status: run.failed ? 207 : 200 });
}
