'use client';

import * as Dialog from '@radix-ui/react-dialog';
import * as Menu from '@radix-ui/react-dropdown-menu';
import { ArrowUpRight, Check, ChevronDown, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { resolveStore, storeRank } from '@/lib/zone/stores';
import type { PublicArtist, StoreLink, Track } from '@/lib/zone/types';
import { Artwork } from './artwork';
import { StoreBadge } from './store-badge';

type Tile = { track: Track; artist: PublicArtist; id: string };

const FONT = '-apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", var(--font-geist-sans), "Helvetica Neue", Arial, sans-serif';

const dayOf = (date?: string) => (date ? new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${date}T00:00:00Z`)) : '');

function Avatar({ artist, size }: { artist: Pick<PublicArtist, 'name' | 'avatarUrl'>; size: number }) {
  const [failed, setFailed] = useState(false);
  return artist.avatarUrl && !failed ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={artist.avatarUrl} alt="" width={size} height={size} onError={() => setFailed(true)} className="shrink-0 rounded-full object-cover ring-1 ring-white/10" style={{ width: size, height: size }} />
  ) : (
    <span className="grid shrink-0 place-items-center rounded-full bg-white/[0.12] font-semibold text-white/80" style={{ width: size, height: size, fontSize: size * 0.42 }}>
      {artist.name.slice(0, 1)}
    </span>
  );
}

function links(list: StoreLink[]) {
  return list.map(link => ({ link, store: resolveStore(link.platform, link.url) })).sort((a, b) => storeRank(a.store.id) - storeRank(b.store.id) || a.store.name.localeCompare(b.store.name));
}

/* ---------- header ---------- */

function ArtistMenu({ artists, selected, total, onSelect }: { artists: PublicArtist[]; selected: PublicArtist | null; total: number; onSelect: (slug: string | null) => void }) {
  const row = 'flex w-full cursor-default select-none items-center gap-3 rounded-[10px] px-2.5 py-2 text-left text-[15px] text-white/90 outline-none data-[highlighted]:bg-white/10';
  return (
    <Menu.Root>
      <Menu.Trigger className="group flex h-9 max-w-[62vw] items-center gap-2 rounded-full bg-white/[0.08] pl-1.5 pr-3 text-[14px] font-medium text-white outline-none ring-1 ring-inset ring-white/[0.08] transition-colors hover:bg-white/[0.14] focus-visible:ring-2 focus-visible:ring-white/60 data-[state=open]:bg-white/[0.16]">
        {selected ? <Avatar artist={selected} size={24} /> : <span className="ml-1.5" />}
        <span className="truncate">{selected ? selected.name : 'All artists'}</span>
        <ChevronDown className="size-3.5 shrink-0 text-white/50 transition-transform duration-200 group-data-[state=open]:rotate-180" strokeWidth={2.5} />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Content
          align="center"
          sideOffset={10}
          style={{ fontFamily: FONT }}
          className="z-50 max-h-[70vh] w-[min(92vw,340px)] origin-top overflow-y-auto rounded-[18px] border border-white/10 bg-[#1c1c1e]/75 p-1.5 shadow-[0_24px_80px_rgba(0,0,0,0.6)] backdrop-blur-2xl backdrop-saturate-150 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95"
        >
          <Menu.Item className={row} onSelect={() => onSelect(null)}>
            <span className="grid size-9 place-items-center rounded-full bg-white/10 text-[11px] font-semibold tracking-wide text-white/70">ALL</span>
            <span className="min-w-0 flex-1">
              <span className="block truncate font-medium">All artists</span>
              <span className="block text-[12px] text-white/45">{total} tracks</span>
            </span>
            {!selected && <Check className="size-4 text-white/80" strokeWidth={2.5} />}
          </Menu.Item>
          <div className="mx-2.5 my-1 h-px bg-white/[0.08]" />
          {artists.map(artist => (
            <Menu.Item key={artist.id} className={row} onSelect={() => onSelect(artist.slug)}>
              <Avatar artist={artist} size={36} />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium">{artist.name}</span>
                <span className="block text-[12px] text-white/45">
                  {artist.tracks.length} {artist.tracks.length === 1 ? 'track' : 'tracks'}
                </span>
              </span>
              {selected?.id === artist.id && <Check className="size-4 text-white/80" strokeWidth={2.5} />}
            </Menu.Item>
          ))}
        </Menu.Content>
      </Menu.Portal>
    </Menu.Root>
  );
}

/* ---------- a track, opened ---------- */

function TrackSheet({ tile, onClose, onStep }: { tile: Tile | null; onClose: () => void; onStep: (by: number) => void }) {
  const [showLyrics, setShowLyrics] = useState(false);
  useEffect(() => setShowLyrics(false), [tile?.id]);
  useEffect(() => {
    if (!tile) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'ArrowRight') onStep(1);
      if (event.key === 'ArrowLeft') onStep(-1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [tile, onStep]);

  const track = tile?.track;
  const stores = useMemo(() => (track ? links(track.storeLinks) : []), [track]);
  const facts = track ? [dayOf(track.releaseDate), track.duration, ...track.genres.slice(0, 3)].filter(Boolean) : [];
  const round = 'grid size-9 place-items-center rounded-full bg-white/10 text-white/80 outline-none backdrop-blur-md transition-colors hover:bg-white/20 focus-visible:ring-2 focus-visible:ring-white/60';

  return (
    <Dialog.Root open={!!tile} onOpenChange={open => !open && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/60 backdrop-blur-md data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
        <Dialog.Content
          style={{ fontFamily: FONT }}
          aria-describedby={undefined}
          onOpenAutoFocus={event => {
            // the sheet itself takes focus, so no button is ringed before a key is pressed
            event.preventDefault();
            (event.currentTarget as HTMLElement).focus();
          }}
          className="fixed inset-x-0 bottom-0 top-10 z-50 flex flex-col overflow-hidden rounded-t-[28px] border border-white/10 bg-[#161617]/85 text-white shadow-[0_40px_120px_rgba(0,0,0,0.7)] outline-none backdrop-blur-3xl backdrop-saturate-150 duration-300 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:slide-out-to-bottom-8 data-[state=open]:slide-in-from-bottom-8 md:inset-x-auto md:bottom-auto md:left-1/2 md:top-1/2 md:h-[min(86vh,720px)] md:w-[min(94vw,1040px)] md:-translate-x-1/2 md:-translate-y-1/2 md:rounded-[28px] md:data-[state=closed]:zoom-out-95 md:data-[state=open]:zoom-in-95"
        >
          {tile && track && (
            <>
              {track.artwork && (
                // the artwork again, blurred far out: the sheet takes the cover's colours
                // eslint-disable-next-line @next/next/no-img-element
                <img src={`/art/${track.artwork}`} alt="" aria-hidden className="pointer-events-none absolute inset-0 h-full w-full scale-150 object-cover opacity-30 blur-[90px] saturate-150" />
              )}
              <div className="absolute right-4 top-4 z-10 flex gap-2">
                <button type="button" onClick={() => onStep(-1)} className={`${round} max-md:hidden`} aria-label="Previous track">
                  <ChevronLeft className="size-4" strokeWidth={2.5} />
                </button>
                <button type="button" onClick={() => onStep(1)} className={`${round} max-md:hidden`} aria-label="Next track">
                  <ChevronRight className="size-4" strokeWidth={2.5} />
                </button>
                <Dialog.Close className={round} aria-label="Close">
                  <X className="size-4" strokeWidth={2.5} />
                </Dialog.Close>
              </div>

              <div className="relative grid min-h-0 flex-1 grid-cols-1 overflow-y-auto md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] md:overflow-hidden">
                <div className="flex flex-col gap-5 p-6 pb-2 pt-16 md:p-9 md:pr-5">
                  <Artwork key={track.ref} track={track} eager className="w-full max-w-[420px] self-center rounded-[18px] shadow-[0_30px_80px_rgba(0,0,0,0.55)] ring-1 ring-white/10 max-md:max-w-[300px]" />
                </div>

                <div className="flex min-h-0 flex-col md:overflow-y-auto">
                  <div className="px-6 pt-4 md:px-9 md:pl-5 md:pt-14">
                    <div className="flex items-center gap-2 text-[13px] font-medium text-white/60">
                      <Avatar artist={tile.artist} size={20} />
                      <span className="truncate">{tile.artist.name}</span>
                    </div>
                    <Dialog.Title className="mt-2 text-balance text-[30px] font-semibold leading-[1.08] tracking-[-0.022em] md:text-[40px]">{track.title}</Dialog.Title>
                    {track.titleOriginal && <p className="mt-1.5 text-[17px] text-white/55">{track.titleOriginal}</p>}
                    {facts.length > 0 && (
                      <ul className="mt-4 flex flex-wrap gap-1.5">
                        {facts.map(fact => (
                          <li key={fact} className="rounded-full bg-white/[0.08] px-2.5 py-1 text-[12px] font-medium text-white/70">
                            {fact}
                          </li>
                        ))}
                      </ul>
                    )}
                    {track.description && <p className="mt-5 max-w-[60ch] whitespace-pre-line text-[15px] leading-relaxed text-white/70">{track.description}</p>}
                  </div>

                  <section className="px-6 pb-2 pt-7 md:px-9 md:pl-5">
                    <h3 className="flex items-baseline justify-between text-[13px] font-semibold text-white/45">
                      <span>Listen on</span>
                      {stores.length > 0 && <span className="font-normal tabular-nums">{stores.length} {stores.length === 1 ? 'store' : 'stores'}</span>}
                    </h3>
                    {stores.length ? (
                      <ul className="mt-3 grid grid-cols-1 gap-1.5 min-[420px]:grid-cols-2">
                        {stores.map(({ link, store }) => (
                          <li key={link.url}>
                            <a
                              href={link.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="group flex h-[52px] items-center gap-3 rounded-[14px] bg-white/[0.06] px-2.5 outline-none ring-1 ring-inset ring-white/[0.05] transition-colors hover:bg-white/[0.12] focus-visible:ring-2 focus-visible:ring-white/60 active:bg-white/[0.16]"
                            >
                              <StoreBadge store={store} />
                              <span className="min-w-0 flex-1 truncate text-[14px] font-medium text-white/90">{store.name}</span>
                              <ArrowUpRight className="size-4 shrink-0 text-white/25 transition-all group-hover:-translate-y-px group-hover:translate-x-px group-hover:text-white/70" strokeWidth={2.25} />
                            </a>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="mt-3 rounded-[14px] bg-white/[0.05] px-4 py-3.5 text-[14px] text-white/50">Store links for this track are on their way.</p>
                    )}
                  </section>

                  {track.lyrics && (
                    <section className="px-6 pt-6 md:px-9 md:pl-5">
                      <button type="button" onClick={() => setShowLyrics(open => !open)} aria-expanded={showLyrics} className="flex items-center gap-1.5 rounded-md text-[13px] font-semibold text-white/45 outline-none transition-colors hover:text-white/80 focus-visible:ring-2 focus-visible:ring-white/60">
                        Lyrics
                        <ChevronDown className={`size-3.5 transition-transform duration-200 ${showLyrics ? 'rotate-180' : ''}`} strokeWidth={2.5} />
                      </button>
                      {showLyrics && <p className="mt-3 whitespace-pre-line text-[15px] leading-[1.7] text-white/75">{track.lyrics}</p>}
                    </section>
                  )}

                  {(track.label || track.isrc) && (
                    <p className="px-6 pt-7 text-[12px] text-white/35 md:px-9 md:pl-5">{[track.label && `℗ ${track.label}`, track.isrc && `ISRC ${track.isrc}`].filter(Boolean).join('  ·  ')}</p>
                  )}
                  <div className="h-9 shrink-0" />
                </div>
              </div>
            </>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

/* ---------- the page ---------- */

export function ZoneHome({ artists }: { artists: PublicArtist[] }) {
  const [artistSlug, setArtistSlug] = useState<string | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);

  const all = useMemo<Tile[]>(
    () =>
      artists
        .flatMap(artist => artist.tracks.map(track => ({ track, artist, id: `${artist.slug}/${track.slug}` })))
        .sort((a, b) => (b.track.releaseDate ?? '').localeCompare(a.track.releaseDate ?? '') || a.track.title.localeCompare(b.track.title)),
    [artists],
  );
  const selected = artists.find(artist => artist.slug === artistSlug) ?? null;
  const tiles = useMemo(() => (selected ? all.filter(tile => tile.artist.id === selected.id) : all), [all, selected]);
  const open = all.find(tile => tile.id === openId) ?? null;

  // the address holds the view (?artist=…&track=…), so a link opens the same thing
  useEffect(() => {
    const read = () => {
      const params = new URLSearchParams(window.location.search);
      setArtistSlug(params.get('artist'));
      setOpenId(params.get('track'));
    };
    read();
    window.addEventListener('popstate', read);
    return () => window.removeEventListener('popstate', read);
  }, []);
  const go = useCallback((next: { artist?: string | null; track?: string | null }, push = false) => {
    const params = new URLSearchParams(window.location.search);
    for (const [key, value] of Object.entries(next)) value ? params.set(key, value) : params.delete(key);
    const query = params.toString();
    window.history[push ? 'pushState' : 'replaceState'](null, '', query ? `?${query}` : window.location.pathname);
    if ('artist' in next) setArtistSlug(next.artist ?? null);
    if ('track' in next) setOpenId(next.track ?? null);
  }, []);
  const step = useCallback(
    (by: number) => {
      const at = tiles.findIndex(tile => tile.id === openId);
      if (at >= 0 && tiles.length > 1) go({ track: tiles[(at + by + tiles.length) % tiles.length].id });
    },
    [tiles, openId, go],
  );

  return (
    <div className="min-h-dvh bg-black text-white antialiased selection:bg-white/25" style={{ fontFamily: FONT }}>
      <style>{'html,body{background:#000}'}</style>

      <header className="fixed inset-x-0 top-0 z-40 border-b border-white/[0.08] bg-black/55 backdrop-blur-2xl backdrop-saturate-[1.8]">
        <div className="grid h-14 grid-cols-[1fr_auto_1fr] items-center gap-3 px-4 md:px-6">
          <a href="/" onClick={event => (event.preventDefault(), go({ artist: null, track: null }), window.scrollTo({ top: 0, behavior: 'smooth' }))} className="flex w-fit items-center gap-2 rounded-md text-[17px] font-semibold tracking-[-0.01em] outline-none focus-visible:ring-2 focus-visible:ring-white/60">
            <span aria-hidden className="grid size-[22px] place-items-center rounded-[7px] bg-white">
              <span className="size-2 rounded-full bg-black" />
            </span>
            <span>
              Zone<span className="max-sm:hidden"> Music</span>
            </span>
          </a>
          <ArtistMenu artists={artists} selected={selected} total={all.length} onSelect={slug => (go({ artist: slug }), window.scrollTo({ top: 0 }))} />
          <p className="justify-self-end text-[13px] tabular-nums text-white/45">
            {tiles.length} <span className="max-sm:hidden">{tiles.length === 1 ? 'track' : 'tracks'}</span>
          </p>
        </div>
      </header>

      <main className="pt-14">
        {selected && (
          <section className="flex flex-col gap-4 px-4 py-8 md:flex-row md:items-center md:gap-6 md:px-6 md:py-10">
            <Avatar artist={selected} size={72} />
            <div className="min-w-0 flex-1">
              <h1 className="text-[34px] font-semibold leading-none tracking-[-0.025em] md:text-[48px]">{selected.name}</h1>
              {selected.tagline && <p className="mt-2 max-w-[70ch] text-[16px] leading-snug text-white/55 md:text-[18px]">{selected.tagline}</p>}
            </div>
            {selected.links.length > 0 && (
              <ul className="flex flex-wrap gap-2">
                {links(selected.links).map(({ link, store }) => (
                  <li key={link.url}>
                    <a href={link.url} target="_blank" rel="noopener noreferrer" title={store.name} aria-label={`${selected.name} on ${store.name}`} className="block rounded-[11px] outline-none transition-transform hover:scale-110 focus-visible:ring-2 focus-visible:ring-white/60">
                      <StoreBadge store={store} size={38} />
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}

        {tiles.length ? (
          <ul className="zone-grid grid grid-cols-2 gap-[2px] sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 min-[1800px]:grid-cols-8">
            {tiles.map((tile, index) => (
              <li key={tile.id} className="zone-tile" style={{ animationDelay: `${Math.min(index, 24) * 28}ms` }}>
                <button type="button" onClick={() => go({ track: tile.id }, true)} className="group relative block w-full overflow-hidden outline-none focus-visible:z-10 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white" aria-label={`${tile.track.title}, ${tile.artist.name}`}>
                  <Artwork track={tile.track} eager={index < 12} className="transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.045] group-focus-visible:scale-[1.045]" />
                  <span className="pointer-events-none absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-black/85 via-black/20 to-transparent p-3 text-left opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus-visible:opacity-100 md:p-4">
                    <span className="line-clamp-2 text-[14px] font-semibold leading-tight tracking-[-0.01em] md:text-[15px]">{tile.track.title}</span>
                    <span className="mt-0.5 truncate text-[12px] text-white/60">{tile.artist.name}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <div className="grid min-h-[70dvh] place-items-center px-6 text-center">
            <div>
              <p className="text-[28px] font-semibold tracking-[-0.02em]">{selected ? `No tracks from ${selected.name} yet` : 'The music is on its way'}</p>
              <p className="mt-2 text-[16px] text-white/50">New releases appear here as soon as they are out.</p>
            </div>
          </div>
        )}
      </main>

      <footer className="flex flex-col items-center justify-between gap-2 px-4 py-10 text-[12px] text-white/35 md:flex-row md:px-6">
        <p>© {new Date().getFullYear()} Zone Music. All music written and produced in-house.</p>
        <a href="mailto:contact@getinto.zone" className="rounded outline-none transition-colors hover:text-white/70 focus-visible:ring-2 focus-visible:ring-white/60">
          contact@getinto.zone
        </a>
      </footer>

      <TrackSheet tile={open} onClose={() => go({ track: null })} onStep={step} />
    </div>
  );
}
