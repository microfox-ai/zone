import { ZoneHome } from '@/components/zone/zone-home';
import { getPublicCatalog } from '@/lib/zone/catalog';
import type { PublicArtist } from '@/lib/zone/types';

export const revalidate = 300;

/**
 * The homepage: every released track as a square, by artist. The artists and tracks are written on
 * /admin (a hidden page: nothing here links to it) from MediaMake's song libraries.
 */
export default async function HomePage() {
  let artists: PublicArtist[] = [];
  try {
    artists = await getPublicCatalog();
  } catch (error) {
    console.error('[zone] The catalog could not be read:', error);
  }
  return <ZoneHome artists={artists} />;
}
