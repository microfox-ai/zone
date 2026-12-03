'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { toast } from 'sonner';
import { addSeedArtists, createArtist } from '@/app/admin/actions';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export function ArtistStarter({ empty }: { empty: boolean }) {
  const router = useRouter();
  const [name, setName] = useState('');
  const [busy, start] = useTransition();
  const add = (event: React.FormEvent) => {
    event.preventDefault();
    start(async () => {
      const res = await createArtist(name);
      if (!res.ok) return void toast.error(res.error);
      router.push(`/admin/artists/${res.id}`);
    });
  };
  const seed = () =>
    start(async () => {
      const res = await addSeedArtists();
      if (!res.ok) return void toast.error(res.error);
      toast.success(`Added ${res.added} ${res.added === 1 ? 'artist' : 'artists'} as drafts`);
      router.refresh();
    });
  return (
    <div className="mt-8">
      <form onSubmit={add} className="flex max-w-md gap-2">
        <Input value={name} onChange={event => setName(event.target.value)} placeholder="New artist name" aria-label="New artist name" maxLength={80} required />
        <Button type="submit" disabled={busy || !name.trim()}>
          Add artist
        </Button>
      </form>
      {empty && (
        <div className="mt-6 rounded-xl border border-dashed p-6">
          <p className="text-sm font-medium">No artists yet</p>
          <p className="mt-1 max-w-prose text-sm text-muted-foreground">Start with the five artists the old homepage named (Get into Zone, Anime Music Zone, Super Mel, Blade &amp; Choir, Rakahbus), with their pictures and profile links. They are added as drafts.</p>
          <Button variant="secondary" className="mt-4" onClick={seed} disabled={busy}>
            Add the five Zone artists
          </Button>
        </div>
      )}
    </div>
  );
}
