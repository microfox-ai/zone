import { randomBytes } from 'crypto';
import { revalidateTag, unstable_cache } from 'next/cache';
import { library, MediaMakeError, type LibraryEntry } from './mediamake';
import { brandUrl, forgetBrandPictures } from './brand';
import { kv } from './store';
import type { Artist, BrandPicture, BrandSlot, PublicArtist, StoreLink, Track } from './types';

/**
 * The artists and their tracks. An artist is written on /admin; its tracks are a copy of the
 * released songs of a MediaMake Library collection, taken when an admin syncs. The public site
 * reads only this copy, so it works with nobody signed in.
 */
const ARTISTS = 'artists';
const tracksKey = (artistId: string) => `tracks:${artistId}`;
const ART_INDEX = 'art-index';
export const CATALOG_TAG = 'zone-catalog';

export const slugify = (text: string) =>
  text
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);

const text = (value: unknown, max = 400) => (typeof value === 'string' ? value.trim().slice(0, max) : '');
const isWebLink = (url: string) => /^https?:\/\/[^\s]+$/i.test(url);

export function cleanLinks(raw: unknown): StoreLink[] {
  const seen = new Set<string>();
  const out: StoreLink[] = [];
  for (const item of Array.isArray(raw) ? raw : []) {
    const platform = text((item as StoreLink)?.platform, 60);
    const url = text((item as StoreLink)?.url, 2000);
    if (!isWebLink(url) || seen.has(url)) continue;
    seen.add(url);
    out.push({ platform, url });
  }
  return out.slice(0, 120);
}

/* ---------- artists ---------- */

export async function listArtists(): Promise<Artist[]> {
  return ((await kv().get<Artist[]>(ARTISTS)) ?? []).sort((a, b) => a.order - b.order || a.name.localeCompare(b.name));
}

export const getArtist = async (id: string) => (await listArtists()).find(artist => artist.id === id) ?? null;

export type ArtistInput = Partial<Pick<Artist, 'name' | 'slug' | 'tagline' | 'bio' | 'avatarUrl' | 'links' | 'published' | 'order' | 'source'>>;

export async function saveArtist(id: string | null, input: ArtistInput): Promise<{ artist?: Artist; error?: string }> {
  const artists = await listArtists();
  const current = id ? artists.find(artist => artist.id === id) : undefined;
  if (id && !current) return { error: 'That artist is gone' };
  const now = new Date().toISOString();
  const name = input.name !== undefined ? text(input.name, 80) : (current?.name ?? '');
  if (!name) return { error: 'An artist needs a name' };
  const slug = slugify(input.slug !== undefined && text(input.slug) ? text(input.slug) : (current?.slug ?? name)) || `artist-${randomBytes(3).toString('hex')}`;
  if (artists.some(artist => artist.slug === slug && artist.id !== current?.id)) return { error: `Another artist already uses the address "${slug}"` };
  const avatarUrl = input.avatarUrl !== undefined ? text(input.avatarUrl, 2000) : (current?.avatarUrl ?? '');
  if (avatarUrl && !isWebLink(avatarUrl)) return { error: 'The picture is a link that starts with https://' };
  const artist: Artist = {
    id: current?.id ?? randomBytes(8).toString('hex'),
    slug,
    name,
    tagline: input.tagline !== undefined ? text(input.tagline, 160) : (current?.tagline ?? ''),
    bio: input.bio !== undefined ? text(input.bio, 4000) : (current?.bio ?? ''),
    avatarUrl,
    links: input.links !== undefined ? cleanLinks(input.links) : (current?.links ?? []),
    published: input.published ?? current?.published ?? false,
    order: input.order ?? current?.order ?? artists.length,
    source: 'source' in input ? input.source : current?.source,
    ...(current?.brand && { brand: current.brand }),
    syncedAt: current?.syncedAt,
    syncNote: current?.syncNote,
    createdAt: current?.createdAt ?? now,
    updatedAt: now,
  };
  await kv().set(ARTISTS, [...artists.filter(one => one.id !== artist.id), artist]);
  revalidateTag(CATALOG_TAG);
  return { artist };
}

/** Every kept picture some artist uses. */
const pictureIds = (artists: Artist[]) => new Set(artists.flatMap(artist => Object.values(artist.brand ?? {}).map(picture => picture.id)));

/** Puts pictures in an artist's slots (null empties a slot) and deletes the ones nobody uses now. */
export async function setArtistBrand(id: string, changes: Partial<Record<BrandSlot, BrandPicture | null>>): Promise<{ error?: string }> {
  const artists = await listArtists();
  const artist = artists.find(one => one.id === id);
  if (!artist) return { error: 'That artist is gone' };
  const brand = { ...artist.brand };
  const before = Object.values(brand).map(picture => picture.id);
  for (const [slot, picture] of Object.entries(changes) as [BrandSlot, BrandPicture | null][]) {
    if (picture) brand[slot] = picture;
    else delete brand[slot];
  }
  const next = artists.map(one => (one.id === id ? { ...one, brand, updatedAt: new Date().toISOString() } : one));
  await kv().set(ARTISTS, next);
  await forgetBrandPictures(before, pictureIds(next));
  revalidateTag(CATALOG_TAG);
  return {};
}

export async function deleteArtist(id: string) {
  const all = await listArtists();
  const rest = all.filter(artist => artist.id !== id);
  await kv().set(ARTISTS, rest);
  await forgetBrandPictures([...pictureIds(all.filter(artist => artist.id === id))], pictureIds(rest));
  await kv().del(tracksKey(id));
  await rebuildArtIndex();
  revalidateTag(CATALOG_TAG);
}

/* ---------- tracks ---------- */

export const listTracks = async (artistId: string) => (await kv().get<Track[]>(tracksKey(artistId))) ?? [];

export async function setTrackHidden(artistId: string, ref: string, hidden: boolean) {
  await kv().set(tracksKey(artistId), (await listTracks(artistId)).map(track => (track.ref === ref ? { ...track, hidden } : track)));
  revalidateTag(CATALOG_TAG);
}

const isReleased = (use: unknown) => typeof use === 'string' && use.trim().toLowerCase() === 'released';

/** What the public site may show of a song. The private fields (internal description, DistroKid details) are left behind. */
function trackOf(entry: LibraryEntry, before?: Track): Track {
  const f = entry.fields ?? {};
  const artwork = (entry.slots?.artwork ?? []).find(file => file.type === 'image' && /^[a-f0-9]{64}$/i.test(file.sha256));
  return {
    ref: `${entry.collection}/${entry.slug}`,
    slug: entry.slug,
    rev: entry.rev,
    title: text(f.title, 200) || entry.title,
    ...(text(f.titleOriginal, 200) && { titleOriginal: text(f.titleOriginal, 200) }),
    ...(text(f.artist, 120) && { artist: text(f.artist, 120) }),
    ...(text(f.duration, 12) && { duration: text(f.duration, 12) }),
    ...(/^\d{4}-\d{2}-\d{2}/.test(text(f.releaseDate)) && { releaseDate: text(f.releaseDate).slice(0, 10) }),
    genres: Array.isArray(f.genres) ? f.genres.filter((genre): genre is string => typeof genre === 'string').slice(0, 8) : [],
    ...(text(f.label, 120) && { label: text(f.label, 120) }),
    ...(text(f.isrc, 20) && { isrc: text(f.isrc, 20) }),
    ...(text(f.description, 4000) && { description: text(f.description, 4000) }),
    ...(text(f.lyrics, 20000) && { lyrics: text(f.lyrics, 20000) }),
    storeLinks: cleanLinks(f.storeLinks),
    ...(artwork && { artwork: artwork.sha256.toLowerCase() }),
    ...(before?.hidden && { hidden: true }),
  };
}

async function inBatches<T, R>(items: T[], size: number, run: (item: T) => Promise<R>): Promise<R[]> {
  const out: R[] = [];
  for (let at = 0; at < items.length; at += size) out.push(...(await Promise.all(items.slice(at, at + size).map(run))));
  return out;
}

/**
 * Copies an artist's released songs from their MediaMake collection. Only songs whose Use is
 * "Released" come over: an unreleased or internal song never reaches the public site, and one that
 * stops being released is dropped on the next sync. A song that did not change is not read again.
 */
export async function syncArtist(artistId: string): Promise<{ count?: number; error?: string }> {
  const artist = await getArtist(artistId);
  if (!artist) return { error: 'That artist is gone' };
  const source = artist.source;
  if (!source) return { error: 'Pick a MediaMake library for this artist first' };
  const note = async (syncNote: string, done: boolean) => {
    const artists = await listArtists();
    await kv().set(ARTISTS, artists.map(one => (one.id === artistId ? { ...one, syncNote, ...(done && { syncedAt: new Date().toISOString() }) } : one)));
  };
  try {
    const wanted = source.artistFilter?.trim().toLowerCase();
    const hits = (await library.all(source.connectedBy, source.spaceId, source.collection, { use: 'released', ...(wanted && { artist: source.artistFilter! }) })).filter(
      hit => isReleased(hit.facts?.use) && (!wanted || String(hit.facts?.artist ?? '').trim().toLowerCase() === wanted),
    );
    const before = new Map((await listTracks(artistId)).map(track => [track.ref, track]));
    const tracks = (
      await inBatches(hits, 6, async hit => {
        const known = before.get(hit.ref);
        if (known && known.rev === hit.rev) return known;
        const entry = await library.entry(source.connectedBy, source.spaceId, hit.ref);
        // the search and the entry are two reads: a song changed in between is judged by the entry
        return isReleased(entry.fields?.use) ? trackOf({ ...entry, collection: hit.ref.split('/')[0] }, known) : null;
      })
    ).filter((track): track is Track => !!track);
    tracks.sort((a, b) => (b.releaseDate ?? '').localeCompare(a.releaseDate ?? '') || a.title.localeCompare(b.title));
    await kv().set(tracksKey(artistId), tracks);
    await note(`${tracks.length} released ${tracks.length === 1 ? 'song' : 'songs'}`, true);
    await rebuildArtIndex();
    revalidateTag(CATALOG_TAG);
    return { count: tracks.length };
  } catch (error) {
    const message = error instanceof MediaMakeError ? error.message : 'The sync failed';
    if (!(error instanceof MediaMakeError)) console.error('[zone] sync', error);
    await note(`Last sync failed: ${message}`, false);
    return { error: message };
  }
}

/** What the last daily sync did, for the admin to read. */
export interface SyncRun {
  at: string;
  synced: number;
  failed: number;
  artists: { name: string; count?: number; error?: string }[];
}
const LAST_RUN = 'sync:last-run';

/** Every artist that has a library, one after the other, as the Sync button does for one. */
export async function syncAll(): Promise<SyncRun> {
  const run: SyncRun = { at: new Date().toISOString(), synced: 0, failed: 0, artists: [] };
  for (const artist of await listArtists()) {
    if (!artist.source) continue;
    const done = await syncArtist(artist.id);
    run.artists.push({ name: artist.name, ...done });
    if (done.error) run.failed += 1;
    else run.synced += 1;
  }
  await kv().set(LAST_RUN, run);
  return run;
}

export const lastSyncRun = () => kv().get<SyncRun>(LAST_RUN);

/* ---------- artwork ---------- */

export interface ArtSource {
  artistId: string;
  ref: string;
}

/** Which song each artwork belongs to, so /art/<sha> serves only pictures of songs on the site. */
async function rebuildArtIndex() {
  const index: Record<string, ArtSource> = {};
  for (const artist of await listArtists()) for (const track of await listTracks(artist.id)) if (track.artwork) index[track.artwork] = { artistId: artist.id, ref: track.ref };
  await kv().set(ART_INDEX, index);
}

export const artSource = async (sha: string) => ((await kv().get<Record<string, ArtSource>>(ART_INDEX)) ?? {})[sha] ?? null;

/* ---------- the public site ---------- */

async function loadPublic(): Promise<PublicArtist[]> {
  const artists = (await listArtists()).filter(artist => artist.published);
  return Promise.all(
    artists.map(async ({ id, slug, name, tagline, bio, avatarUrl, links, brand }) => ({
      id,
      slug,
      name,
      tagline,
      bio,
      avatarUrl: brandUrl(brand?.profile) ?? avatarUrl,
      ...(brand?.logo && { logo: { url: brandUrl(brand.logo)!, wide: !!brand.logo.width && !!brand.logo.height && brand.logo.width / brand.logo.height > 1.6 } }),
      ...(brand?.favicon && { favicon: brandUrl(brand.favicon) }),
      ...(brand?.banner && { banner: brandUrl(brand.banner) }),
      links,
      tracks: (await listTracks(id)).filter(track => !track.hidden),
    })),
  );
}

export const getPublicCatalog = unstable_cache(loadPublic, ['zone-public-catalog'], { tags: [CATALOG_TAG], revalidate: 300 });
