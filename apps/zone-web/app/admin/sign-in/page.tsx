import { redirect } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { getViewer } from '@/lib/zone/session';
import { storeIsDurable } from '@/lib/zone/store';

export const dynamic = 'force-dynamic';

const ERRORS: Record<string, string> = {
  'not-invited': 'That MediaMake account is not on this site’s team. Ask an admin to add your address, then sign in again.',
  'no-email': 'That MediaMake account has no verified email address. Add one in MediaMake, then sign in again.',
  cancelled: 'The sign-in was cancelled.',
  expired: 'The sign-in took too long or was opened twice. Try again.',
  unreachable: 'MediaMake could not be reached. Try again in a moment.',
  refused: 'MediaMake answered, but would not register this site for sign-in. The site’s server log has its reason.',
  'store-failed': 'This site’s database did not answer, so the sign-in could not be kept. Check its Redis settings, then try again.',
  failed: 'MediaMake could not finish the sign-in. Try again.',
};

export default async function SignInPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  if (await getViewer()) redirect('/admin');
  // with nowhere to keep a sign-in, no attempt can work: say what to set up, whatever was tried
  const ready = storeIsDurable();
  const error = ready ? ERRORS[(await searchParams).error ?? ''] : undefined;
  return (
    <main className="grid min-h-dvh place-items-center px-6">
      <div className="w-full max-w-[360px]">
        <span aria-hidden className="grid size-10 place-items-center rounded-xl bg-white">
          <span className="size-3.5 rounded-full bg-black" />
        </span>
        <h1 className="mt-6 text-2xl font-semibold tracking-tight">Zone Music Admin</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">Sign in with the MediaMake account your songs live in. It also connects that account’s song libraries to this site.</p>
        {error && (
          <p role="alert" className="mt-5 rounded-lg border border-destructive/30 bg-destructive/10 px-3.5 py-3 text-sm text-destructive">
            {error}
          </p>
        )}
        {ready ? (
          <Button asChild size="lg" className="mt-6 h-11 w-full text-[15px]">
            {/* a plain link: the route answers with a redirect to MediaMake */}
            <a href="/admin/auth/start">Continue with MediaMake</a>
          </Button>
        ) : (
          <div role="alert" className="mt-5 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3.5 py-3 text-sm leading-relaxed text-amber-200">
            <p className="font-medium text-amber-100">One thing to set up first</p>
            <p className="mt-1">
              This site has no database yet, so it cannot keep a sign-in, the team list or the tracks. In the site’s Vercel project, open Storage, add an Upstash Redis database and connect it to the project, then redeploy.
            </p>
            <p className="mt-2 text-xs text-amber-200/70">
              It is read from <code>UPSTASH_REDIS_REST_URL</code> and <code>UPSTASH_REDIS_REST_TOKEN</code>, or <code>KV_REST_API_URL</code> and <code>KV_REST_API_TOKEN</code>.
            </p>
          </div>
        )}
        <p className="mt-4 text-xs text-muted-foreground">Only people on the team list can sign in.</p>
      </div>
    </main>
  );
}
