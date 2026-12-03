import { randomBytes } from 'crypto';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { roleOf } from './admins';
import { kv } from './store';
import type { AdminRole, AdminSession } from './types';

/**
 * The /admin sign-in: its own cookie and records, apart from the app's `session_token`. A session
 * only says who signed in with MediaMake; whether they may still open /admin is read from the
 * team list on every request, so removing someone takes effect at once.
 */
export const ADMIN_COOKIE = 'zone_admin';
const SESSION_SECONDS = 60 * 60 * 24 * 14;

export interface Viewer {
  email: string;
  name?: string;
  role: AdminRole;
}

export async function startSession(email: string, name?: string) {
  const id = randomBytes(32).toString('hex');
  await kv().set(`session:${id}`, { id, email, name, expires: Date.now() + SESSION_SECONDS * 1000 } satisfies AdminSession, SESSION_SECONDS);
  (await cookies()).set(ADMIN_COOKIE, id, { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', maxAge: SESSION_SECONDS, path: '/admin' });
}

export async function endSession() {
  const jar = await cookies();
  const id = jar.get(ADMIN_COOKIE)?.value;
  if (id) await kv().del(`session:${id}`);
  jar.delete({ name: ADMIN_COOKIE, path: '/admin' });
}

export async function getViewer(): Promise<Viewer | null> {
  const id = (await cookies()).get(ADMIN_COOKIE)?.value;
  if (!id || !/^[a-f0-9]{64}$/.test(id)) return null;
  const session = await kv().get<AdminSession>(`session:${id}`);
  if (!session || session.expires < Date.now()) return null;
  const role = await roleOf(session.email);
  return role ? { email: session.email, name: session.name, role } : null;
}

/** For pages: the signed-in viewer, or off to the sign-in page. */
export async function requireViewer(): Promise<Viewer> {
  const viewer = await getViewer();
  if (!viewer) redirect('/admin/sign-in');
  return viewer;
}

/** For actions: throws when the caller may not do it. */
export async function requireRole(role: AdminRole = 'editor'): Promise<Viewer> {
  const viewer = await getViewer();
  if (!viewer) throw new Error('Sign in first');
  if (role === 'admin' && viewer.role !== 'admin') throw new Error('Only an admin can do that');
  return viewer;
}
