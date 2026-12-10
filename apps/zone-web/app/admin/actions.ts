'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { removeAdmin, saveAdmin } from '@/lib/zone/admins';
import { BRAND_SLOTS, keepBrandPicture } from '@/lib/zone/brand';
import { deleteArtist, getArtist, listArtists, saveArtist, setArtistBrand, setTrackHidden, syncArtist, type ArtistInput } from '@/lib/zone/catalog';
import { dropConnection, getConnection, library, MediaMakeError, saveConnection, whoIs } from '@/lib/zone/mediamake';
import { SEED_ARTISTS } from '@/lib/zone/seed';
import { endSession, requireRole } from '@/lib/zone/session';
import type { AdminRole, ArtistSource, BrandPicture, BrandSlot } from '@/lib/zone/types';

/**
 * Everything /admin changes. Each action checks who is calling first: a session cookie alone is
 * not enough, the address must still be on the team list.
 */
type Result<T = object> = ({ ok: true } & T) | { ok: false; error: string };

const fail = (error: unknown): { ok: false; error: string } => {
  if (!(error instanceof MediaMakeError) && !(error instanceof Error && /^(Sign in first|Only an admin)/.test(error.message))) console.error('[zone] admin action', error);
  return { ok: false, error: error instanceof Error ? error.message : 'Something went wrong' };
};

export async function signOut() {
  await endSession();
  redirect('/admin/sign-in');
}

/* ---------- artists ---------- */

export async function createArtist(name: string): Promise<Result<{ id: string }>> {
  try {
    await requireRole();
    const saved = await saveArtist(null, { name });
    if (!saved.artist) return { ok: false, error: saved.error! };
    revalidatePath('/admin');
    return { ok: true, id: saved.artist.id };
  } catch (error) {
    return fail(error);
  }
}

export async function addSeedArtists(): Promise<Result<{ added: number }>> {
  try {
    await requireRole();
    const have = new Set((await listArtists()).map(artist => artist.name.toLowerCase()));
    let added = 0;
    for (const seed of SEED_ARTISTS) {
      if (have.has(seed.name!.toLowerCase())) continue;
      if ((await saveArtist(null, seed)).artist) added += 1;
    }
    revalidatePath('/admin');
    return { ok: true, added };
  } catch (error) {
    return fail(error);
  }
}

export async function updateArtist(id: string, input: Pick<ArtistInput, 'name' | 'slug' | 'tagline' | 'bio' | 'avatarUrl' | 'links' | 'published'>): Promise<Result> {
  try {
    await requireRole();
    const { name, slug, tagline, bio, avatarUrl, links, published } = input;
    const saved = await saveArtist(id, { name, slug, tagline, bio, avatarUrl, links, published });
    if (!saved.artist) return { ok: false, error: saved.error! };
    revalidatePath('/admin', 'layout');
    return { ok: true };
  } catch (error) {
    return fail(error);
  }
}

export async function removeArtist(id: string): Promise<Result> {
  try {
    await requireRole();
    await deleteArtist(id);
    revalidatePath('/admin', 'layout');
    return { ok: true };
  } catch (error) {
    return fail(error);
  }
}

/** The song libraries the caller's MediaMake account can open: each space's Songs collections. */
export async function loadLibraries(): Promise<Result<{ spaces: { id: string; name: string; collections: { slug: string; name: string; entries: number; artists: string[] }[] }[] }>> {
  try {
    const viewer = await requireRole();
    const spaces = await library.spaces(viewer.email);
    return {
      ok: true,
      spaces: spaces
        .map(({ space, collections }) => ({
          id: space.id,
          name: space.personal ? `${space.name} (personal)` : space.name,
          collections: collections.filter(one => one.template === 'songs').map(one => ({ slug: one.slug, name: one.shared ? `${one.name} (shared by ${one.shared.by})` : one.name, entries: one.entries, artists: one.learned?.artist ?? [] })),
        }))
        .filter(space => space.collections.length),
    };
  } catch (error) {
    return fail(error);
  }
}

export async function setArtistSource(id: string, source: Pick<ArtistSource, 'spaceId' | 'spaceName' | 'collection' | 'collectionName' | 'artistFilter'> | null): Promise<Result> {
  try {
    const viewer = await requireRole();
    if (!(await getArtist(id))) return { ok: false, error: 'That artist is gone' };
    if (source) {
      // only a library the caller can open themselves: the sync then reads it as them
      const spaces = await library.spaces(viewer.email);
      const found = spaces.find(one => one.space.id === source.spaceId)?.collections.find(one => one.slug === source.collection && one.template === 'songs');
      if (!found) return { ok: false, error: 'Your MediaMake account cannot open that song library' };
    }
    const saved = await saveArtist(id, {
      source: source ? { spaceId: source.spaceId, spaceName: source.spaceName.slice(0, 120), collection: source.collection, collectionName: source.collectionName.slice(0, 120), artistFilter: source.artistFilter?.trim().slice(0, 120) || undefined, connectedBy: viewer.email } : undefined,
    });
    if (!saved.artist) return { ok: false, error: saved.error! };
    revalidatePath('/admin', 'layout');
    return { ok: true };
  } catch (error) {
    return fail(error);
  }
}

export async function runSync(id: string): Promise<Result<{ count: number }>> {
  try {
    await requireRole();
    const done = await syncArtist(id);
    revalidatePath('/admin', 'layout');
    return done.error ? { ok: false, error: done.error } : { ok: true, count: done.count ?? 0 };
  } catch (error) {
    return fail(error);
  }
}

const MAX_UPLOAD = 4 * 1024 * 1024;

/**
 * Sets one of an artist's pictures from a file of its brand folder (`file` in the form), or empties
 * the slot when the form has no file. The browser sends one picture a call, made small first.
 */
export async function setBrandPicture(artistId: string, slot: BrandSlot, form: FormData): Promise<Result<{ picture: BrandPicture | null }>> {
  try {
    await requireRole();
    if (!BRAND_SLOTS.includes(slot)) return { ok: false, error: 'Unknown picture' };
    if (!(await getArtist(artistId))) return { ok: false, error: 'That artist is gone' };
    const file = form.get('file');
    let picture: BrandPicture | null = null;
    if (file instanceof File && file.size) {
      if (file.size > MAX_UPLOAD) return { ok: false, error: `${file.name} is too large (4 MB at most)` };
      try {
        picture = await keepBrandPicture(slot, Buffer.from(await file.arrayBuffer()), String(form.get('name') || file.name));
      } catch (error) {
        return { ok: false, error: error instanceof Error && /picture|\.ico/.test(error.message) ? error.message : `${file.name} could not be read as a picture` };
      }
    }
    const saved = await setArtistBrand(artistId, { [slot]: picture });
    if (saved.error) return { ok: false, error: saved.error };
    revalidatePath('/admin', 'layout');
    return { ok: true, picture };
  } catch (error) {
    return fail(error);
  }
}

export async function hideTrack(artistId: string, ref: string, hidden: boolean): Promise<Result> {
  try {
    await requireRole();
    await setTrackHidden(artistId, ref, hidden);
    revalidatePath('/admin', 'layout');
    return { ok: true };
  } catch (error) {
    return fail(error);
  }
}

/* ---------- team ---------- */

export async function addTeamMember(email: string, role: AdminRole): Promise<Result> {
  try {
    const viewer = await requireRole('admin');
    const saved = await saveAdmin(email, role === 'admin' ? 'admin' : 'editor', viewer.email);
    if (saved.error) return { ok: false, error: saved.error };
    revalidatePath('/admin/team');
    return { ok: true };
  } catch (error) {
    return fail(error);
  }
}

export async function removeTeamMember(email: string): Promise<Result> {
  try {
    const viewer = await requireRole('admin');
    if (email.trim().toLowerCase() === viewer.email) return { ok: false, error: 'You cannot remove yourself' };
    const removed = await removeAdmin(email);
    if (removed.error) return { ok: false, error: removed.error };
    revalidatePath('/admin/team');
    return { ok: true };
  } catch (error) {
    return fail(error);
  }
}

/* ---------- the MediaMake connection ---------- */

/** An API key in place of the sign-in's tokens. It must belong to the same MediaMake account the admin signs in with. */
export async function connectApiKey(apiKey: string): Promise<Result> {
  try {
    const viewer = await requireRole();
    const key = apiKey.trim();
    if (key.length < 16 || key.length > 400 || /\s/.test(key)) return { ok: false, error: 'That does not look like a MediaMake API key' };
    const account = await whoIs(key);
    if ((account.email ?? '').toLowerCase() !== viewer.email) return { ok: false, error: `That key belongs to another MediaMake account${account.email ? '' : ' (one with no email address)'}. Use a key of the account you signed in with` };
    await saveConnection({ email: viewer.email, clientId: account.clientId, name: account.name, tier: account.tier, kind: 'apikey', apiKey: key, connectedAt: new Date().toISOString() });
    revalidatePath('/admin/connection');
    return { ok: true };
  } catch (error) {
    return fail(error);
  }
}

/** Takes the key away. The admin signs in again, which connects their account with fresh tokens. */
export async function forgetApiKey() {
  const viewer = await requireRole();
  if ((await getConnection(viewer.email))?.kind === 'apikey') await dropConnection(viewer.email);
  await endSession();
  redirect('/admin/sign-in');
}

export async function testConnection(): Promise<Result<{ spaces: number; collections: number }>> {
  try {
    const viewer = await requireRole();
    const spaces = await library.spaces(viewer.email);
    return { ok: true, spaces: spaces.length, collections: spaces.reduce((sum, space) => sum + space.collections.filter(one => one.template === 'songs').length, 0) };
  } catch (error) {
    return fail(error);
  }
}
