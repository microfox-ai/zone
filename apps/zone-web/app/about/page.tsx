import type { Metadata } from 'next';
import { ZoneAbout } from '@/components/zone/about';
import { readSite } from '@/lib/zone/sites';

export const metadata: Metadata = {
  title: 'About Us · Zone Music',
  description: "'Zone Music' is a professional music production studio where original music is created in-house.",
};

export default async function AboutPage() {
  return <ZoneAbout name={(await readSite()).artist?.name} />;
}
