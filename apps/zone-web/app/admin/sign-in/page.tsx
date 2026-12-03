import { redirect } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { getViewer } from '@/lib/zone/session';

export const dynamic = 'force-dynamic';

const ERRORS: Record<string, string> = {
  'not-invited': 'That MediaMake account is not on this site’s team. Ask an admin to add your address, then sign in again.',
  'no-email': 'That MediaMake account has no verified email address. Add one in MediaMake, then sign in again.',
  cancelled: 'The sign-in was cancelled.',
  expired: 'The sign-in took too long or was opened twice. Try again.',
  unreachable: 'MediaMake could not be reached. Try again in a moment.',
  failed: 'MediaMake could not finish the sign-in. Try again.',
};

export default async function SignInPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  if (await getViewer()) redirect('/admin');
  const error = ERRORS[(await searchParams).error ?? ''];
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
        <Button asChild size="lg" className="mt-6 h-11 w-full text-[15px]">
          {/* a plain link: the route answers with a redirect to MediaMake */}
          <a href="/admin/auth/start">Continue with MediaMake</a>
        </Button>
        <p className="mt-4 text-xs text-muted-foreground">Only people on the team list can sign in.</p>
      </div>
    </main>
  );
}
