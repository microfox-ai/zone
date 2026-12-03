'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { toast } from 'sonner';
import { connectApiKey, forgetApiKey, testConnection } from '@/app/admin/actions';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

interface View {
  email: string;
  clientId?: string;
  name?: string;
  tier?: string;
  kind: 'oauth' | 'apikey';
  connectedAt: string;
  keyEnd?: string;
}

export function ConnectionPanel({ connection, site }: { connection: View | null; site: string }) {
  const router = useRouter();
  const [busy, start] = useTransition();
  const [key, setKey] = useState('');
  const test = () =>
    start(async () => {
      const res = await testConnection();
      res.ok ? toast.success(`Connected. ${res.collections} song ${res.collections === 1 ? 'library' : 'libraries'} in ${res.spaces} ${res.spaces === 1 ? 'space' : 'spaces'}`) : toast.error(res.error);
    });
  const useKey = (event: React.FormEvent) => {
    event.preventDefault();
    start(async () => {
      const res = await connectApiKey(key);
      if (!res.ok) return void toast.error(res.error);
      setKey('');
      toast.success('This site now reads MediaMake with your API key');
      router.refresh();
    });
  };
  return (
    <div className="mt-8 grid max-w-2xl gap-6">
      <div className="rounded-xl border bg-card/40 p-5">
        <div className="flex flex-wrap items-center gap-3">
          <span className={`size-2 rounded-full ${connection ? 'bg-emerald-400' : 'bg-amber-400'}`} />
          <p className="text-sm font-medium">{connection ? `Connected as ${connection.name || connection.email}` : 'Not connected'}</p>
          {connection?.tier && <Badge variant="secondary" className="capitalize">{connection.tier}</Badge>}
          <Button variant="secondary" size="sm" className="ml-auto" onClick={test} disabled={busy || !connection}>
            Test
          </Button>
        </div>
        <p className="mt-2 text-sm text-muted-foreground">
          {connection
            ? connection.kind === 'apikey'
              ? `With an API key ending in ${connection.keyEnd}. It works until the key is disabled in MediaMake.`
              : 'With your MediaMake sign-in. It renews itself and lasts as long as someone signs in or syncs at least once every 30 days.'
            : 'Sign out and sign in again with MediaMake to connect your account.'}
        </p>
        <p className="mt-2 text-xs text-muted-foreground">MediaMake at {site.replace(/^https?:\/\//, '')}. The Cloud Library is open to Cohort members and admins there.</p>
      </div>

      <form onSubmit={useKey} className="rounded-xl border p-5">
        <Label htmlFor="key">Use an API key instead</Label>
        <p className="mt-1.5 text-sm text-muted-foreground">From the API Keys page of the MediaMake account you signed in with. It is kept on this site’s server and never shown again.</p>
        <div className="mt-3 flex gap-2">
          <Input id="key" type="password" value={key} onChange={event => setKey(event.target.value)} placeholder="MediaMake API key" autoComplete="off" />
          <Button type="submit" disabled={busy || !key.trim()}>
            Use key
          </Button>
        </div>
        {connection?.kind === 'apikey' && (
          <Button type="button" variant="ghost" size="sm" className="mt-3 text-muted-foreground" disabled={busy} onClick={() => start(() => forgetApiKey())}>
            Remove the key and sign in again
          </Button>
        )}
      </form>
    </div>
  );
}
