import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { getPublicCatalog } from './catalog';
import type { PublicArtist } from './types';

/**
 * Which artist a domain opens on. One template serves every artist's domain: the address a visitor
 * came to picks the artist whose site it is, and any other address gets the default one.
 * A new domain is one more line in `DOMAIN_ARTISTS` (the domain without `www.`, the artist's slug).
 */
export const DEFAULT_ARTIST = 'get-into-zone';

export const DOMAIN_ARTISTS: Record<string, string> = {
  'getinto.zone': 'get-into-zone',
};

/** The domain a request came to: lower case, without its port or a leading `www.`. */
export function hostOf(headers: Pick<Headers, 'get'>) {
  const host = (headers.get('x-forwarded-host') ?? headers.get('host') ?? '').split(',')[0].trim().toLowerCase();
  return host.replace(/:\d+$/, '').replace(/^www\./, '');
}

const slugOf = (name: string) =>
  name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

/**
 * The artist whose site this domain is: the one its line names, else the default artist, else the
 * first artist there is (so a renamed or unpublished artist never leaves the page without one).
 */
export function siteArtist<T extends { slug: string; name: string }>(artists: T[], host: string): T | null {
  const find = (slug: string) => artists.find(artist => artist.slug === slug) ?? artists.find(artist => slugOf(artist.name) === slug);
  return find(DOMAIN_ARTISTS[host] ?? DEFAULT_ARTIST) ?? find(DEFAULT_ARTIST) ?? artists[0] ?? null;
}

/** What a page of the public site shows: the artists, and the one whose site this request's domain is. */
export async function readSite(): Promise<{ artists: PublicArtist[]; artist: PublicArtist | null; origin: string }> {
  let artists: PublicArtist[] = [];
  try {
    artists = await getPublicCatalog();
  } catch (error) {
    console.error('[zone] The catalog could not be read:', error);
  }
  const head = await headers();
  const host = (head.get('x-forwarded-host') ?? head.get('host') ?? 'localhost').split(',')[0].trim();
  const origin = process.env.ZONE_PUBLIC_URL?.replace(/\/+$/, '') || `${head.get('x-forwarded-proto')?.split(',')[0] ?? (/^(localhost|127\.0\.0\.1)(:|$)/.test(host) ? 'http' : 'https')}://${host}`;
  return { artists, artist: siteArtist(artists, hostOf(head)), origin };
}

/** The tab icon and the picture a shared link shows: the site's artist's favicon and banner, when it has them. */
export function brandMetadata(artist: PublicArtist | null, origin: string): Metadata {
  return {
    metadataBase: new URL(origin),
    ...(artist?.favicon && { icons: { icon: [{ url: artist.favicon }], apple: [{ url: artist.favicon }] } }),
    ...(artist?.banner && { openGraph: { title: artist.name, ...(artist.tagline && { description: artist.tagline }), images: [{ url: artist.banner }] }, twitter: { card: 'summary_large_image', images: [artist.banner] } }),
  };
}
