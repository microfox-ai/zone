import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArtistEditor } from '@/components/zone-admin/artist-editor';
import { getArtist, listTracks } from '@/lib/zone/catalog';
import { connectionView, getConnection } from '@/lib/zone/mediamake';
import { requireViewer } from '@/lib/zone/session';

export const maxDuration = 60;

export default async function ArtistPage({ params }: { params: Promise<{ id: string }> }) {
  const viewer = await requireViewer();
  const artist = await getArtist((await params).id);
  if (!artist) notFound();
  const [tracks, connection] = await Promise.all([listTracks(artist.id), getConnection(viewer.email)]);
  return (
    <>
      <Link href="/admin" className="text-sm text-muted-foreground hover:text-foreground">
        ← Artists
      </Link>
      <ArtistEditor key={artist.updatedAt} artist={artist} tracks={tracks.map(({ lyrics: _lyrics, description: _description, ...track }) => track)} connected={!!connectionView(connection)} />
    </>
  );
}
