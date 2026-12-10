'use client';

import * as Dialog from '@radix-ui/react-dialog';
import * as Menu from '@radix-ui/react-dropdown-menu';
import { Check, ChevronDown, ChevronLeft, ChevronRight, Mail, Move, Search, X } from 'lucide-react';
import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { resolveStore, storeRank } from '@/lib/zone/stores';
import type { PublicArtist, StoreLink } from '@/lib/zone/types';
import { Artwork } from './artwork';
import { StoreBadge } from './store-badge';
import { TrackCanvas, type Tile } from './track-canvas';
import { Wordmark } from './wordmark';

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
      {/* on a phone the name is already at the top left, so the button is the picture alone */}
      <Menu.Trigger
        aria-label={`Artist: ${selected ? selected.name : 'All artists'}`}
        className="group flex h-9 max-w-[40vw] shrink-0 items-center gap-2 rounded-full bg-white/[0.08] pl-1.5 pr-3 text-[14px] font-medium text-white outline-none ring-1 ring-inset ring-white/[0.08] transition-colors hover:bg-white/[0.14] focus-visible:ring-2 focus-visible:ring-white/60 data-[state=open]:bg-white/[0.16] md:max-w-[50vw]"
      >
        {selected ? <Avatar artist={selected} size={24} /> : <span className="ml-1.5" />}
        <span className={`truncate ${selected ? 'max-md:hidden' : ''}`}>
          {selected ? selected.name : 'All'}
          {!selected && <span className="max-md:hidden"> artists</span>}
        </span>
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

/* ---------- a track, opened: a page of its own ---------- */

type Part = 'listen' | 'lyrics' | 'about';
const ROUND = 'grid size-9 place-items-center rounded-full bg-white/10 text-white/80 outline-none transition-colors hover:bg-white/20 focus-visible:ring-2 focus-visible:ring-white/60 active:bg-white/25';

function TrackPage({ tile, total, opener, onClose, onStep }: { tile: Tile | null; total: number; opener: React.RefObject<HTMLElement | null>; onClose: () => void; onStep: (by: number) => void }) {
  const [part, setPart] = useState<Part>('listen');
  // the first track waits for the canvas to shut; the next ones, stepped to, come at once
  const stepped = useRef(false);
  useEffect(() => {
    setPart('listen');
    if (!tile) stepped.current = false;
  }, [tile?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!tile) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
      stepped.current = true;
      onStep(event.key === 'ArrowRight' ? 1 : -1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [tile, onStep]);

  const track = tile?.track;
  const stores = useMemo(() => (track ? links(track.storeLinks) : []), [track]);
  const parts: [Part, string][] = track ? [['listen', 'Listen'], ...(track.lyrics ? ([['lyrics', 'Lyrics']] as [Part, string][]) : []), ...(track.description ? ([['about', 'About']] as [Part, string][]) : [])] : [];
  const facts: [string, React.ReactNode][] = tile && track
    ? ([
        ['Artist', <span key="a" className="flex items-center gap-2"><Avatar artist={tile.artist} size={20} /><span className="truncate">{tile.artist.name}</span></span>],
        ['Released', dayOf(track.releaseDate)],
        ['Length', track.duration],
        ['Genre', track.genres.slice(0, 3).join(', ')],
        ['Label', track.label],
        ['ISRC', track.isrc],
      ] as [string, React.ReactNode][]).filter(([, value]) => value)
    : [];
  const step = (by: number) => {
    stepped.current = true;
    onStep(by);
  };

  return (
    <Dialog.Root open={!!tile} onOpenChange={open => !open && onClose()}>
      <Dialog.Portal>
        <Dialog.Content
          style={{ fontFamily: FONT }}
          aria-describedby={undefined}
          onOpenAutoFocus={event => {
            // the page itself takes focus, so no button is ringed before a key is pressed
            event.preventDefault();
            (event.currentTarget as HTMLElement).focus();
          }}
          onCloseAutoFocus={event => {
            // back to the square the track was opened from
            event.preventDefault();
            opener.current?.focus({ preventScroll: true });
          }}
          className="zone-page fixed inset-0 z-50 flex flex-col bg-black text-white antialiased outline-none selection:bg-white/25"
        >
          {tile && track && (
            <>
              <div className="flex h-14 shrink-0 items-center justify-between gap-3 px-4 md:px-6">
                <p className="text-[15px] font-medium tabular-nums tracking-[-0.01em]">
                  {String(tile.no).padStart(3, '0')}
                  <span className="text-white/35"> / {String(total).padStart(3, '0')}</span>
                </p>
                <div className="flex items-center gap-2">
                  <button type="button" onClick={() => step(-1)} className={ROUND} aria-label="Previous track">
                    <ChevronLeft className="size-4" strokeWidth={2.5} />
                  </button>
                  <button type="button" onClick={() => step(1)} className={ROUND} aria-label="Next track">
                    <ChevronRight className="size-4" strokeWidth={2.5} />
                  </button>
                  <Dialog.Close className="ml-1 flex h-9 items-center gap-1.5 rounded-full bg-white pl-3 pr-3.5 text-[14px] font-medium text-black outline-none transition-colors hover:bg-white/85 focus-visible:ring-2 focus-visible:ring-white/60 focus-visible:ring-offset-2 focus-visible:ring-offset-black active:bg-white/75">
                    <X className="size-4" strokeWidth={2.5} />
                    Close
                  </Dialog.Close>
                </div>
              </div>

              <div key={tile.id} className="min-h-0 flex-1 overflow-y-auto lg:overflow-hidden" style={{ '--wait': stepped.current ? '0.05s' : '0.5s', '--art': 'min(calc(100dvh - 190px), 38vw)' } as React.CSSProperties}>
                <div className="grid grid-cols-1 gap-y-8 px-4 pb-12 pt-2 md:px-6 lg:h-full lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] lg:items-center lg:gap-x-[4.5vw] lg:pb-14 lg:pt-0">
                  {/* centre: the artwork, drawn in from the left */}
                  <div className="zone-wipe mx-auto w-full max-w-[440px] lg:order-2 lg:w-[var(--art)] lg:max-w-none">
                    <Artwork track={track} eager />
                  </div>

                  {/* right, at the foot: what the track is */}
                  <div className="flex min-w-0 flex-col justify-end lg:order-3 lg:h-[var(--art)]">
                    <p className="zone-rise text-[13px] text-white/45" style={{ '--i': 3 } as React.CSSProperties}>
                      Title
                    </p>
                    <Dialog.Title className="zone-rise mt-1 text-balance text-[30px] font-semibold leading-[1.08] tracking-[-0.022em] xl:text-[36px]" style={{ '--i': 4 } as React.CSSProperties}>
                      {track.title}
                    </Dialog.Title>
                    {track.titleOriginal && (
                      <p className="zone-rise mt-1.5 text-[17px] text-white/55" style={{ '--i': 5 } as React.CSSProperties}>
                        {track.titleOriginal}
                      </p>
                    )}
                    <dl className="mt-7 grid grid-cols-2 gap-x-6 gap-y-5">
                      {facts.map(([label, value], index) => (
                        <div key={label} className="zone-rise min-w-0" style={{ '--i': 6 + index } as React.CSSProperties}>
                          <dt className="text-[13px] text-white/45">{label}</dt>
                          <dd className="mt-0.5 truncate text-[15px] text-white/90">{value}</dd>
                        </div>
                      ))}
                    </dl>
                  </div>

                  {/* left: where to listen, the words, and what it is about */}
                  <div className="flex min-w-0 flex-col lg:order-1 lg:h-[var(--art)]">
                    <div className="zone-rise flex h-9 shrink-0 items-center justify-between gap-3" style={{ '--i': 0 } as React.CSSProperties}>
                      {parts.length > 1 ? (
                        <div role="tablist" aria-label="About this track" className="flex rounded-full bg-white/[0.08] p-[3px]">
                          {parts.map(([id, name]) => (
                            <button
                              key={id}
                              type="button"
                              role="tab"
                              aria-selected={part === id}
                              onClick={() => setPart(id)}
                              className="h-[30px] rounded-full px-3.5 text-[13px] font-medium text-white/60 outline-none transition-colors hover:text-white focus-visible:ring-2 focus-visible:ring-white/60 aria-selected:bg-white/[0.16] aria-selected:text-white"
                            >
                              {name}
                            </button>
                          ))}
                        </div>
                      ) : (
                        <h3 className="text-[13px] text-white/45">Listen on</h3>
                      )}
                      {part === 'listen' && stores.length > 0 && (
                        <p className="text-[13px] tabular-nums text-white/45">
                          {stores.length} {stores.length === 1 ? 'store' : 'stores'}
                        </p>
                      )}
                    </div>

                    <div
                      role="tabpanel"
                      className="zone-rise mt-4 min-h-0 flex-1 lg:-mx-2 lg:overflow-y-auto lg:px-2 lg:pb-8 lg:[mask-image:linear-gradient(to_bottom,black_calc(100%-36px),transparent)]"
                      style={{ '--i': 1 } as React.CSSProperties}
                    >
                      {part === 'listen' &&
                        (stores.length ? (
                          <ul className="grid grid-cols-[repeat(auto-fill,minmax(68px,1fr))] gap-x-1 gap-y-1">
                            {stores.map(({ link, store }) => (
                              <li key={link.url}>
                                <a
                                  href={link.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  title={`Listen on ${store.name}`}
                                  className="group flex flex-col items-center gap-2 rounded-[16px] px-1 pb-2 pt-2.5 outline-none transition-colors hover:bg-white/[0.07] focus-visible:ring-2 focus-visible:ring-white/60 active:bg-white/[0.12]"
                                >
                                  <span className="transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.08]">
                                    <StoreBadge store={store} size={46} />
                                  </span>
                                  <span className="line-clamp-2 text-center text-[11px] leading-[1.2] text-white/60 transition-colors group-hover:text-white">{store.name}</span>
                                </a>
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <p className="rounded-[14px] bg-white/[0.05] px-4 py-3.5 text-[14px] text-white/50">Store links for this track are on their way.</p>
                        ))}
                      {part === 'lyrics' && <p className="whitespace-pre-line text-[15px] leading-[1.75] text-white/75">{track.lyrics}</p>}
                      {part === 'about' && <p className="whitespace-pre-line text-[15px] leading-[1.7] text-white/75">{track.description}</p>}
                    </div>
                  </div>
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

const GLASS = 'border border-white/10 bg-[#1c1c1e]/60 shadow-[0_12px_40px_rgba(0,0,0,0.45)] backdrop-blur-2xl backdrop-saturate-[1.8]';

/** `?artist=all` shows every artist; with no `artist` the page shows the artist whose site it is. */
const ALL = 'all';

export function ZoneHome({ artists, home, first }: { artists: PublicArtist[]; home: string | null; first: { artist: string | null; track: string | null } }) {
  const [artistSlug, setArtistSlug] = useState<string | null>(first.artist);
  const [openId, setOpenId] = useState<string | null>(first.track);
  const [query, setQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [explored, setExplored] = useState(false);
  const opener = useRef<HTMLElement | null>(null);

  // every track has its number for good, counted from the first release; the newest come first
  const all = useMemo<Tile[]>(
    () =>
      artists
        .flatMap(artist => artist.tracks.map(track => ({ track, artist, id: `${artist.slug}/${track.slug}` })))
        .sort((a, b) => (a.track.releaseDate ?? '9').localeCompare(b.track.releaseDate ?? '9') || a.track.title.localeCompare(b.track.title))
        .map((tile, index) => ({ ...tile, no: index + 1 }))
        .reverse(),
    [artists],
  );
  // the site is one artist's (the domain picks which, on the server); the menu can show another, or all
  const site = artists.find(artist => artist.slug === home) ?? null;
  const selected = artistSlug === ALL ? null : (artists.find(artist => artist.slug === artistSlug) ?? site);
  const shown = selected ?? site;
  const name = shown?.name ?? 'Zone Music';
  const tiles = useMemo(() => {
    const words = query.trim().toLowerCase();
    return all.filter(tile => (!selected || tile.artist.id === selected.id) && (!words || [tile.track.title, tile.track.titleOriginal, tile.artist.name, ...tile.track.genres].some(text => text?.toLowerCase().includes(words))));
  }, [all, selected, query]);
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
    for (const [key, value] of Object.entries(next)) {
      if (value) params.set(key, value);
      else params.delete(key);
    }
    const address = params.toString();
    window.history[push ? 'pushState' : 'replaceState'](null, '', address ? `?${address}` : window.location.pathname);
    if ('artist' in next) setArtistSlug(next.artist ?? null);
    if ('track' in next) setOpenId(next.track ?? null);
  }, []);
  const step = useCallback(
    (by: number) => {
      // a link can open a track of an artist who is not the one showing: then the steps go through every track
      const pool = tiles.some(tile => tile.id === openId) ? tiles : all;
      const at = pool.findIndex(tile => tile.id === openId);
      if (at >= 0 && pool.length > 1) go({ track: pool[(at + by + pool.length) % pool.length].id });
    },
    [tiles, all, openId, go],
  );

  // the hint goes once the canvas has been moved
  useEffect(() => {
    if (explored) return;
    const done = () => setExplored(true);
    window.addEventListener('wheel', done, { passive: true, once: true });
    window.addEventListener('pointerdown', done, { once: true });
    return () => {
      window.removeEventListener('wheel', done);
      window.removeEventListener('pointerdown', done);
    };
  }, [explored]);

  const field = 'h-9 w-full min-w-0 bg-transparent text-[14px] text-white outline-none placeholder:text-white/40 [&::-webkit-search-cancel-button]:hidden';
  const search = (autoFocus?: boolean) => (
    <>
      <Search className="size-3.5 shrink-0 text-white/45" strokeWidth={2.5} />
      <input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Search" aria-label="Search tracks" autoFocus={autoFocus} autoComplete="off" spellCheck={false} className={field} />
      {query && (
        <button type="button" onClick={() => setQuery('')} aria-label="Clear search" className="grid size-4 shrink-0 place-items-center rounded-full bg-white/30 text-black outline-none hover:bg-white/50 focus-visible:ring-2 focus-visible:ring-white/60">
          <X className="size-2.5" strokeWidth={3.5} />
        </button>
      )}
    </>
  );

  return (
    <div className="fixed inset-0 overflow-hidden bg-black text-white antialiased selection:bg-white/25" style={{ fontFamily: FONT }}>
      <style>{'html,body{background:#000;overflow:hidden;overscroll-behavior:none}'}</style>
      <h1 className="sr-only">{name}: every track</h1>

      {/* the header comes first for the Tab key; the canvas runs under it */}
      <header className="fixed inset-x-0 top-0 z-40 border-b border-white/[0.08] bg-black/45 backdrop-blur-2xl backdrop-saturate-[1.8]">
        <div className="flex h-14 items-center gap-3 px-4 md:grid md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] md:px-6">
          <Link
            href="/"
            onClick={event => {
              event.preventDefault();
              setQuery('');
              go({ artist: null, track: null });
            }}
            className="flex min-w-0 items-center gap-2 rounded-md text-[17px] max-md:flex-1 md:w-fit md:max-w-full font-semibold tracking-[-0.01em] outline-none focus-visible:ring-2 focus-visible:ring-white/60"
          >
            <Wordmark name={name} logo={shown?.logo} />
          </Link>
          <ArtistMenu artists={artists} selected={selected} total={all.length} onSelect={slug => go({ artist: slug === null ? ALL : slug === home ? null : slug })} />
          <div className="flex shrink-0 items-center gap-2 justify-self-end md:gap-3">
            <Link href="/about" className="rounded-md px-1 text-[14px] font-medium text-white/70 outline-none transition-colors hover:text-white focus-visible:ring-2 focus-visible:ring-white/60">
              About
            </Link>
            <label className="flex h-9 w-[min(240px,22vw)] items-center gap-2 rounded-full bg-white/[0.08] px-3 ring-1 ring-inset ring-white/[0.08] transition-colors focus-within:bg-white/[0.14] focus-within:ring-white/25 hover:bg-white/[0.12] max-md:hidden">{search()}</label>
            <button
              type="button"
              onClick={() => {
                setSearching(on => !on);
                setQuery('');
              }}
              aria-label={searching ? 'Close search' : 'Search tracks'}
              aria-expanded={searching}
              className={`${ROUND} md:hidden`}
            >
              {searching ? <X className="size-4" strokeWidth={2.5} /> : <Search className="size-4" strokeWidth={2.5} />}
            </button>
          </div>
        </div>
        {searching && (
          <div className="px-4 pb-3 md:hidden">
            <label className="flex h-10 items-center gap-2 rounded-[12px] bg-white/[0.1] px-3">{search(true)}</label>
          </div>
        )}
      </header>

      {tiles.length ? (
        <TrackCanvas key={selected?.slug ?? 'all'} tiles={tiles} collapsed={!!open} paused={!!open} onOpen={id => ((opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null), go({ track: id }, true))} />
      ) : (
        <div className="grid h-full place-items-center px-6 text-center">
          <div>
            <p className="text-[28px] font-semibold tracking-[-0.02em]">{query.trim() ? `Nothing matches “${query.trim()}”` : selected ? `No tracks from ${selected.name} yet` : 'The music is on its way'}</p>
            <p className="mt-2 text-[16px] text-white/50">{query.trim() ? 'Try another title, artist or genre.' : 'New releases appear here as soon as they are out.'}</p>
          </div>
        </div>
      )}

      {/* over the canvas, at the foot: who is showing on the left, how much on the right */}
      <div className={`pointer-events-none fixed inset-x-0 bottom-0 z-30 flex items-end justify-between gap-3 p-4 transition-opacity duration-300 md:p-6 ${open ? 'opacity-0' : ''}`}>
        {selected ? (
          <section key={selected.id} aria-label={selected.name} className={`pointer-events-auto flex min-w-0 max-w-[min(100%,560px)] animate-in items-center gap-3 rounded-[22px] p-3 pr-4 duration-500 fade-in-0 slide-in-from-bottom-2 ${GLASS}`}>
            <Avatar artist={selected} size={48} />
            <div className="min-w-0 flex-1">
              <h2 className="truncate text-[16px] font-semibold tracking-[-0.01em]">{selected.name}</h2>
              {selected.tagline && <p className="line-clamp-2 text-[13px] leading-snug text-white/55">{selected.tagline}</p>}
            </div>
            {selected.links.length > 0 && (
              <ul className="flex shrink-0 gap-1.5 max-sm:hidden">
                {links(selected.links)
                  .slice(0, 5)
                  .map(({ link, store }) => (
                    <li key={link.url}>
                      <a href={link.url} target="_blank" rel="noopener noreferrer" title={store.name} aria-label={`${selected.name} on ${store.name}`} className="block rounded-[10px] outline-none transition-transform hover:scale-110 focus-visible:ring-2 focus-visible:ring-white/60">
                        <StoreBadge store={store} size={34} />
                      </a>
                    </li>
                  ))}
              </ul>
            )}
          </section>
        ) : (
          <p className={`flex h-9 items-center gap-2 rounded-full px-3.5 text-[13px] text-white/70 transition-opacity duration-700 ${GLASS} ${explored || !tiles.length ? 'opacity-0' : ''}`}>
            <Move className="size-3.5" strokeWidth={2.25} />
            Drag to explore
          </p>
        )}
        <div className={`pointer-events-auto flex h-9 shrink-0 items-center gap-3 rounded-full pl-3.5 pr-1.5 text-[13px] tabular-nums text-white/70 ${GLASS}`}>
          <span>
            {tiles.length} {tiles.length === 1 ? 'track' : 'tracks'}
          </span>
          <a href="mailto:contact@getinto.zone" title="contact@getinto.zone" aria-label="Email Zone Music" className="grid size-6 place-items-center rounded-full bg-white/10 text-white/70 outline-none transition-colors hover:bg-white/20 hover:text-white focus-visible:ring-2 focus-visible:ring-white/60">
            <Mail className="size-3" strokeWidth={2.5} />
          </a>
        </div>
      </div>

      <TrackPage tile={open} total={all.length} opener={opener} onClose={() => go({ track: null })} onStep={step} />
    </div>
  );
}
