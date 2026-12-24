import type { Metadata } from 'next';
import { ZoneAbout } from '@/components/zone/about';
import { brandMetadata, readSite } from '@/lib/zone/sites';

export async function generateMetadata(): Promise<Metadata> {
  const { artist, origin } = await readSite();
  return {
    title: 'About Us · Zone Music',
    description: "'Zone Music' is a professional music production studio where original music is created in-house.",
    ...brandMetadata(artist, origin),
  };
}

export default async function AboutPage() {
  const { artist } = await readSite();
  return <ZoneAbout name={artist?.name} logo={artist?.logo} />;
}
