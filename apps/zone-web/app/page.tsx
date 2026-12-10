import type { Metadata } from 'next';
import { ZoneHome } from '@/components/zone/zone-home';
import { brandMetadata, readSite } from '@/lib/zone/sites';

export async function generateMetadata(): Promise<Metadata> {
  const { artist, origin } = await readSite();
  return artist ? { title: artist.name, ...(artist.tagline && { description: artist.tagline }), ...brandMetadata(artist, origin) } : {};
}

const one = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value) ?? null;

/**
 * The homepage: every released track as a square. It opens on the artist the domain belongs to
 * (`lib/zone/sites.ts`), and the header's menu shows another artist or all of them. The artists and
 * tracks are written on /admin (a hidden page: nothing here links to it) from MediaMake's song libraries.
 */
export default async function HomePage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const [{ artists, artist }, params] = await Promise.all([readSite(), searchParams]);
  return <ZoneHome artists={artists} home={artist?.slug ?? null} first={{ artist: one(params.artist), track: one(params.track) }} />;
}
