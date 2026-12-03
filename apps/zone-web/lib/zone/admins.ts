import { createHash } from 'crypto';
import { kv } from './store';
import type { AdminRole, AdminUser } from './types';

/**
 * Who may open /admin. The first admins are named by the deployment and can never be removed
 * here: by `ZONE_ADMIN_EMAILS` (comma separated), and by the SHA-256 of an address below, so the
 * owner's address is not written in a public repository. Everyone else is added and removed by an
 * admin on /admin/team.
 */
const ROOT_ADMIN_HASHES = ['f4dc604a6f5d48dbfaa9e09898f6ff141aa25d432bf884091284b1a35f040006'];

const KEY = 'admins';

export const cleanEmail = (email: unknown) => (typeof email === 'string' ? email.trim().toLowerCase() : '');
export const validEmail = (email: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 200;

export function isRootAdmin(email: string) {
  const address = cleanEmail(email);
  if (!address) return false;
  const named = (process.env.ZONE_ADMIN_EMAILS ?? '').split(',').map(cleanEmail).filter(Boolean);
  return named.includes(address) || ROOT_ADMIN_HASHES.includes(createHash('sha256').update(address).digest('hex'));
}

const stored = async () => (await kv().get<AdminUser[]>(KEY)) ?? [];

export async function listAdmins(): Promise<AdminUser[]> {
  return (await stored()).map(user => (isRootAdmin(user.email) ? { ...user, role: 'admin' as const, root: true } : { ...user, root: false })).sort((a, b) => Number(b.root) - Number(a.root) || a.email.localeCompare(b.email));
}

/** The role an address has, or null when it may not open /admin. */
export async function roleOf(email: string): Promise<AdminRole | null> {
  const address = cleanEmail(email);
  if (!address) return null;
  if (isRootAdmin(address)) return 'admin';
  return (await stored()).find(user => user.email === address)?.role ?? null;
}

/** A root admin is listed from their first sign-in on, so the team page shows them. */
export async function noteRootAdmin(email: string) {
  const address = cleanEmail(email);
  const list = await stored();
  if (!isRootAdmin(address) || list.some(user => user.email === address)) return;
  await kv().set(KEY, [...list, { email: address, role: 'admin', addedBy: 'deployment', addedAt: new Date().toISOString() } satisfies AdminUser]);
}

export async function saveAdmin(email: string, role: AdminRole, by: string): Promise<{ error?: string }> {
  const address = cleanEmail(email);
  if (!validEmail(address)) return { error: 'That is not an email address' };
  if (isRootAdmin(address)) return { error: 'That address is already an admin' };
  const list = (await stored()).filter(user => user.email !== address);
  const before = (await stored()).find(user => user.email === address);
  await kv().set(KEY, [...list, { email: address, role, addedBy: before?.addedBy ?? by, addedAt: before?.addedAt ?? new Date().toISOString() }]);
  return {};
}

export async function removeAdmin(email: string): Promise<{ error?: string }> {
  const address = cleanEmail(email);
  if (isRootAdmin(address)) return { error: 'The first admin cannot be removed here' };
  await kv().set(KEY, (await stored()).filter(user => user.email !== address));
  await kv().del(`mm:${address}`);
  return {};
}
