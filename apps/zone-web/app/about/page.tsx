import type { Metadata } from 'next';
import { ZoneAbout } from '@/components/zone/about';

export const metadata: Metadata = {
  title: 'About Us · Zone Music',
  description: "'Zone Music' is a professional music production studio where original music is created in-house.",
};

export default function AboutPage() {
  return <ZoneAbout />;
}
