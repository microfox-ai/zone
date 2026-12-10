'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Plus, RefreshCw, Trash2 } from 'lucide-react';
import { useState, useTransition } from 'react';
import { toast } from 'sonner';
import { hideTrack, loadLibraries, removeArtist, runSync, setArtistSource, updateArtist } from '@/app/admin/actions';
import { Artwork } from '@/components/zone/artwork';
import { StoreBadge } from '@/components/zone/store-badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { resolveStore } from '@/lib/zone/stores';
import type { Artist, StoreLink, Track } from '@/lib/zone/types';
import { BrandFolder } from './brand-folder';

type Libraries = { id: string; name: string; collections: { slug: string; name: string; entries: number; artists: string[] }[] }[];

const selectClass = 'h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 dark:bg-input/30';

function Section({ title, hint, children }: { title: string; hint?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="grid gap-6 border-t py-10 md:grid-cols-[220px_1fr]">
      <div>
        <h2 className="text-sm font-semibold">{title}</h2>
        {hint && <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{hint}</p>}
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  );
}

const when = (iso?: string) => (iso ? new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(iso)) : '');

export function ArtistEditor({ artist, tracks, connected }: { artist: Artist; tracks: Omit<Track, 'lyrics' | 'description'>[]; connected: boolean }) {
  const router = useRouter();
  const [busy, start] = useTransition();
  const [form, setForm] = useState({ name: artist.name, slug: artist.slug, tagline: artist.tagline, bio: artist.bio, avatarUrl: artist.avatarUrl });
  const [links, setLinks] = useState<StoreLink[]>(artist.links);
  const [published, setPublished] = useState(artist.published);
  const set = (key: keyof typeof form) => (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setForm(current => ({ ...current, [key]: event.target.value }));

  const save = (next?: { published: boolean }) =>
    start(async () => {
      const res = await updateArtist(artist.id, { ...form, links: links.filter(link => link.url.trim()), published: next?.published ?? published });
      if (!res.ok) {
        if (next) setPublished(!next.published);
        return void toast.error(res.error);
      }
      toast.success(next ? (next.published ? `${form.name} is on the site` : `${form.name} is a draft again`) : 'Saved');
      router.refresh();
    });

  /* the song library */
  const [libraries, setLibraries] = useState<Libraries | null>(null);
  const [pick, setPick] = useState({ spaceId: artist.source?.spaceId ?? '', collection: artist.source?.collection ?? '', artistFilter: artist.source?.artistFilter ?? '' });
  const space = libraries?.find(one => one.id === pick.spaceId);
  const collection = space?.collections.find(one => one.slug === pick.collection);
  const choose = () =>
    start(async () => {
      const res = await loadLibraries();
      if (!res.ok) return void toast.error(res.error);
      setLibraries(res.spaces);
      if (!res.spaces.length) toast.message('Your MediaMake account has no Songs collection yet');
    });
  const saveSource = () =>
    start(async () => {
      if (!space || !collection) return;
      const res = await setArtistSource(artist.id, { spaceId: space.id, spaceName: space.name, collection: collection.slug, collectionName: collection.name, artistFilter: pick.artistFilter });
      if (!res.ok) return void toast.error(res.error);
      setLibraries(null);
      const synced = await runSync(artist.id);
      synced.ok ? toast.success(`Library connected. ${synced.count} released ${synced.count === 1 ? 'song' : 'songs'} copied`) : toast.error(synced.error);
      router.refresh();
    });
  const sync = () =>
    start(async () => {
      const res = await runSync(artist.id);
      res.ok ? toast.success(`${res.count} released ${res.count === 1 ? 'song' : 'songs'}`) : toast.error(res.error);
      router.refresh();
    });
  const disconnect = () =>
    start(async () => {
      const res = await setArtistSource(artist.id, null);
      if (!res.ok) return void toast.error(res.error);
      router.refresh();
    });

  const toggleTrack = (ref: string, hidden: boolean) =>
    start(async () => {
      const res = await hideTrack(artist.id, ref, hidden);
      if (!res.ok) toast.error(res.error);
      router.refresh();
    });
  const remove = () => {
    if (!window.confirm(`Delete ${artist.name} and its tracks from this site? The songs stay in MediaMake.`)) return;
    start(async () => {
      const res = await removeArtist(artist.id);
      if (!res.ok) return void toast.error(res.error);
      router.push('/admin');
    });
  };

  const shown = tracks.filter(track => !track.hidden).length;

  return (
    <>
      <div className="mt-4 flex flex-wrap items-center gap-4 pb-8">
        {artist.brand?.profile || form.avatarUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={artist.brand?.profile ? `/brand/${artist.brand.profile.id}` : form.avatarUrl} alt="" className="size-14 rounded-full object-cover" />
        ) : (
          <span className="grid size-14 place-items-center rounded-full bg-white/10 text-xl font-semibold">{form.name.slice(0, 1)}</span>
        )}
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-2xl font-semibold tracking-tight">{form.name || 'Untitled artist'}</h1>
          <p className="text-sm text-muted-foreground">
            {shown} of {tracks.length} {tracks.length === 1 ? 'track' : 'tracks'} shown
          </p>
        </div>
        <label className="flex items-center gap-2.5 text-sm">
          <Switch
            checked={published}
            disabled={busy}
            onCheckedChange={value => {
              setPublished(value);
              save({ published: value });
            }}
          />
          {published ? 'On the site' : 'Draft'}
        </label>
        <Button onClick={() => save()} disabled={busy}>
          Save
        </Button>
      </div>

      <Section title="Details" hint="What the homepage shows when this artist is picked in the header.">
        <div className="grid gap-5">
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="grid gap-2">
              <Label htmlFor="name">Name</Label>
              <Input id="name" value={form.name} onChange={set('name')} maxLength={80} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="slug">Address</Label>
              <div className="flex items-center gap-2">
                <span className="text-sm text-muted-foreground">/?artist=</span>
                <Input id="slug" value={form.slug} onChange={set('slug')} maxLength={60} />
              </div>
            </div>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="tagline">One line about the artist</Label>
            <Input id="tagline" value={form.tagline} onChange={set('tagline')} maxLength={160} />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="bio">Bio</Label>
            <Textarea id="bio" value={form.bio} onChange={set('bio')} rows={4} maxLength={4000} />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="avatar">Picture (a link)</Label>
            <Input id="avatar" value={form.avatarUrl} onChange={set('avatarUrl')} placeholder="https://…" inputMode="url" />
            {artist.brand?.profile && <p className="text-xs text-muted-foreground">The profile picture from the brand folder is shown instead.</p>}
          </div>
          <div className="grid gap-2">
            <Label>Profile links</Label>
            <ul className="grid gap-2">
              {links.map((link, index) => (
                <li key={index} className="flex items-center gap-2">
                  <StoreBadge store={resolveStore(link.platform, link.url)} size={36} />
                  <Input value={link.url} onChange={event => setLinks(list => list.map((one, at) => (at === index ? { platform: resolveStore('', event.target.value).known ? resolveStore('', event.target.value).name : one.platform, url: event.target.value } : one)))} placeholder="https://open.spotify.com/artist/…" aria-label="Link" inputMode="url" />
                  <Button type="button" variant="ghost" size="icon" aria-label="Remove link" onClick={() => setLinks(list => list.filter((_, at) => at !== index))}>
                    <Trash2 className="size-4" />
                  </Button>
                </li>
              ))}
            </ul>
            <Button type="button" variant="outline" size="sm" className="w-fit" onClick={() => setLinks(list => [...list, { platform: '', url: '' }])}>
              <Plus className="size-4" /> Add a link
            </Button>
          </div>
        </div>
      </Section>

      <Section
        title="Brand"
        hint="Pick the artist's brand folder (a MediaMake brand kit, or any folder of pictures): the logo, favicon, profile picture and banner are found by their names. Change any of them before saving."
      >
        <BrandFolder artistId={artist.id} brand={artist.brand ?? {}} />
      </Section>

      <Section title="Song library" hint="A Songs collection in MediaMake. Only songs marked Released are copied to the site; internal and unreleased ones never are.">
        {!connected ? (
          <p className="text-sm text-muted-foreground">
            Your MediaMake account is not connected.{' '}
            <Link href="/admin/connection" className="text-foreground underline underline-offset-4">
              Connect it
            </Link>{' '}
            to pick a library.
          </p>
        ) : (
          <div className="grid gap-4">
            {artist.source && (
              <div className="flex flex-wrap items-center gap-3 rounded-xl border bg-card/40 p-4">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">
                    {artist.source.spaceName} › {artist.source.collectionName}
                    {artist.source.artistFilter && ` › ${artist.source.artistFilter}`}
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Read as {artist.source.connectedBy}. {artist.syncNote ?? 'Not synced yet'}
                    {artist.syncedAt && <span suppressHydrationWarning>, {when(artist.syncedAt)}</span>}
                  </p>
                </div>
                <Button variant="secondary" onClick={sync} disabled={busy}>
                  <RefreshCw className={`size-4 ${busy ? 'animate-spin' : ''}`} /> Sync now
                </Button>
              </div>
            )}
            {libraries ? (
              <div className="grid gap-4 rounded-xl border p-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="grid gap-2">
                    <Label htmlFor="space">Space</Label>
                    <select id="space" className={selectClass} value={pick.spaceId} onChange={event => setPick({ spaceId: event.target.value, collection: '', artistFilter: '' })}>
                      <option value="">Choose a space</option>
                      {libraries.map(one => (
                        <option key={one.id} value={one.id}>
                          {one.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="collection">Collection</Label>
                    <select id="collection" className={selectClass} value={pick.collection} disabled={!space} onChange={event => setPick(current => ({ ...current, collection: event.target.value, artistFilter: '' }))}>
                      <option value="">Choose a collection</option>
                      {space?.collections.map(one => (
                        <option key={one.slug} value={one.slug}>
                          {one.name} ({one.entries})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="filter">Which songs</Label>
                  <select id="filter" className={selectClass} value={pick.artistFilter} disabled={!collection} onChange={event => setPick(current => ({ ...current, artistFilter: event.target.value }))}>
                    <option value="">Every released song in the collection</option>
                    {[...new Set([...(collection?.artists ?? []), ...(pick.artistFilter ? [pick.artistFilter] : [])])].map(name => (
                      <option key={name} value={name}>
                        Only songs by {name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex gap-2">
                  <Button onClick={saveSource} disabled={busy || !collection}>
                    Connect and sync
                  </Button>
                  <Button variant="ghost" onClick={() => setLibraries(null)}>
                    Cancel
                  </Button>
                </div>
              </div>
            ) : (
              <div className="flex gap-2">
                <Button variant={artist.source ? 'outline' : 'default'} onClick={choose} disabled={busy}>
                  {artist.source ? 'Change library' : 'Choose a library'}
                </Button>
                {artist.source && (
                  <Button variant="ghost" className="text-muted-foreground" onClick={disconnect} disabled={busy}>
                    Disconnect
                  </Button>
                )}
              </div>
            )}
          </div>
        )}
      </Section>

      <Section title="Tracks" hint="Copied from the library at the last sync, newest first. Switch one off to keep it from the site.">
        {tracks.length ? (
          <ul className="divide-y overflow-hidden rounded-xl border bg-card/40">
            {tracks.map(track => (
              <li key={track.ref} className={`flex items-center gap-3.5 px-3.5 py-2.5 ${track.hidden ? 'opacity-50' : ''}`}>
                <Artwork track={track} className="w-11 shrink-0 rounded-md" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{track.title}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {[track.releaseDate, track.duration, `${track.storeLinks.length} ${track.storeLinks.length === 1 ? 'store' : 'stores'}`, !track.artwork && 'no artwork'].filter(Boolean).join(' · ')}
                  </p>
                </div>
                <Switch checked={!track.hidden} disabled={busy} onCheckedChange={value => toggleTrack(track.ref, !value)} aria-label={`Show ${track.title} on the site`} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">{artist.source ? 'No released songs came over yet. Mark a song Released in MediaMake, then sync.' : 'Connect a song library to bring the tracks in.'}</p>
        )}
      </Section>

      <Section title="Delete" hint="Takes the artist and its tracks off this site. Nothing changes in MediaMake.">
        <Button variant="destructive" onClick={remove} disabled={busy}>
          Delete artist
        </Button>
      </Section>
    </>
  );
}
