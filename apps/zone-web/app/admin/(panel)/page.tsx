import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { ArtistStarter } from '@/components/zone-admin/artist-starter';
import { Badge } from '@/components/ui/badge';
import { lastSyncRun, listArtists, listTracks } from '@/lib/zone/catalog';

export default async function ArtistsPage() {
  const artists = await listArtists();
  const lastRun = await lastSyncRun();
  const daily = !!process.env.CRON_SECRET;
  const counts = await Promise.all(artists.map(async artist => (await listTracks(artist.id)).filter(track => !track.hidden).length));
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Artists</h1>
          <p className="mt-1 text-sm text-muted-foreground">Each artist shows on the homepage with the released songs of its MediaMake library.</p>
        </div>
        <Link href="/" target="_blank" className="text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
          View the site
        </Link>
      </div>

      <ArtistStarter empty={!artists.length} />

      {artists.some(artist => artist.source) && (
        <p className="mt-6 rounded-lg border bg-card/40 px-3.5 py-2.5 text-xs leading-relaxed text-muted-foreground">
          {daily ? (
            <>
              <span className="font-medium text-foreground">Every library is synced once a day.</span>{' '}
              {lastRun ? (
                <>
                  Last run {new Date(lastRun.at).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'UTC' })} UTC: {lastRun.synced} synced
                  {lastRun.failed > 0 && (
                    <span className="text-destructive">
                      , {lastRun.failed} failed ({lastRun.artists.filter(artist => artist.error).map(artist => artist.name).join(', ')})
                    </span>
                  )}
                  .
                </>
              ) : (
                'It has not run yet.'
              )}
            </>
          ) : (
            <>
              <span className="font-medium text-foreground">The daily sync is off.</span> Add <code>CRON_SECRET</code> (any long random text) to the site’s Vercel project and redeploy to turn it on. Until then, songs are only read when Sync is pressed.
            </>
          )}
        </p>
      )}

      {artists.length > 0 && (
        <ul className="mt-6 divide-y overflow-hidden rounded-xl border bg-card/40">
          {artists.map((artist, index) => (
            <li key={artist.id}>
              <Link href={`/admin/artists/${artist.id}`} className="flex items-center gap-4 px-4 py-3.5 transition-colors hover:bg-white/[0.04]">
                {artist.brand?.profile || artist.avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={artist.brand?.profile ? `/brand/${artist.brand.profile.id}` : artist.avatarUrl} alt="" className="size-10 shrink-0 rounded-full object-cover" />
                ) : (
                  <span className="grid size-10 shrink-0 place-items-center rounded-full bg-white/10 text-sm font-semibold">{artist.name.slice(0, 1)}</span>
                )}
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">{artist.name}</span>
                  <span className="block truncate text-xs text-muted-foreground">
                    {artist.source ? `${artist.source.spaceName} › ${artist.source.collectionName}${artist.source.artistFilter ? ` › ${artist.source.artistFilter}` : ''}` : 'No song library yet'}
                  </span>
                </span>
                <span className="text-xs tabular-nums text-muted-foreground max-sm:hidden">
                  {counts[index]} {counts[index] === 1 ? 'track' : 'tracks'}
                </span>
                <Badge variant={artist.published ? 'default' : 'secondary'}>{artist.published ? 'On the site' : 'Draft'}</Badge>
                <ChevronRight className="size-4 text-muted-foreground" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
