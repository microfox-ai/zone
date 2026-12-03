import { createHash, randomBytes } from 'crypto';
import { kv } from './store';
import type { MediaMakeConnection } from './types';

/**
 * MediaMake, as this site uses it.
 *
 * Sign-in is MediaMake's own OAuth 2.1 server (authorization code with PKCE): this site registers
 * itself there once per address (RFC 7591, `/oauth/register`), sends the admin to
 * `/oauth/authorize`, trades the code at `/oauth/token`, and asks `/api/me` who signed in. The
 * same tokens then read the admin's Cloud Library (`/api/library…`), refreshed as they run out. An
 * API key from MediaMake's API Keys page works in their place.
 */
export const mediamakeUrl = () => (process.env.MEDIAMAKE_URL || 'https://mediamake.microfox.app').replace(/\/+$/, '');

const b64url = (bytes: Buffer) => bytes.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

export class MediaMakeError extends Error {
  constructor(
    message: string,
    public status = 500,
  ) {
    super(message);
  }
}

/* ---------- OAuth ---------- */

interface OAuthClient {
  clientId: string;
  clientSecret?: string;
  redirectUri: string;
}

/** This site's OAuth client at MediaMake for one address, registered the first time it is needed. */
async function oauthClient(redirectUri: string): Promise<OAuthClient> {
  if (process.env.MEDIAMAKE_OAUTH_CLIENT_ID) return { clientId: process.env.MEDIAMAKE_OAUTH_CLIENT_ID, clientSecret: process.env.MEDIAMAKE_OAUTH_CLIENT_SECRET, redirectUri };
  const key = `oauth-client:${mediamakeUrl()}:${redirectUri}`;
  const known = await kv().get<OAuthClient>(key);
  if (known) return known;
  const res = await fetch(`${mediamakeUrl()}/oauth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ client_name: 'Zone Music', redirect_uris: [redirectUri], token_endpoint_auth_method: 'client_secret_post', grant_types: ['authorization_code', 'refresh_token'], response_types: ['code'] }),
    cache: 'no-store',
  }).catch(() => null);
  if (!res) throw new MediaMakeError('MediaMake could not be reached to set up sign-in', 503);
  const body = await res.json().catch(() => null);
  // it answered, but would not register this site: its status says why
  if (!res.ok || !body?.client_id) throw new MediaMakeError(body?.error_description || `MediaMake answered ${res.status} to this site's registration`, res.status >= 400 ? res.status : 502);
  const client: OAuthClient = { clientId: body.client_id, clientSecret: body.client_secret, redirectUri };
  await kv().set(key, client);
  return client;
}

/** The address to send the admin to, with what to remember until they come back. */
export async function beginSignIn(redirectUri: string) {
  const client = await oauthClient(redirectUri);
  const state = b64url(randomBytes(24));
  const verifier = b64url(randomBytes(48));
  const url = new URL(`${mediamakeUrl()}/oauth/authorize`);
  url.search = new URLSearchParams({
    response_type: 'code',
    client_id: client.clientId,
    redirect_uri: redirectUri,
    scope: 'mediamake',
    state,
    code_challenge: b64url(createHash('sha256').update(verifier).digest()),
    code_challenge_method: 'S256',
  }).toString();
  return { url: url.toString(), state, verifier };
}

interface Tokens {
  accessToken: string;
  refreshToken?: string;
  expiresAt: number;
}

async function tokenCall(redirectUri: string, params: Record<string, string>): Promise<Tokens> {
  const client = await oauthClient(redirectUri);
  const res = await fetch(`${mediamakeUrl()}/oauth/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ ...params, client_id: client.clientId, ...(client.clientSecret && { client_secret: client.clientSecret }) }),
    cache: 'no-store',
  });
  const body = await res.json().catch(() => null);
  if (!res.ok || !body?.access_token) throw new MediaMakeError(body?.error_description || 'MediaMake refused the sign-in', res.status === 400 || res.status === 401 ? 401 : 502);
  return { accessToken: body.access_token, refreshToken: body.refresh_token, expiresAt: Date.now() + (Number(body.expires_in) || 3600) * 1000 };
}

export const finishSignIn = (redirectUri: string, code: string, verifier: string) => tokenCall(redirectUri, { grant_type: 'authorization_code', code, redirect_uri: redirectUri, code_verifier: verifier });

export interface MediaMakeAccount {
  clientId: string;
  email?: string;
  name?: string;
  tier?: string;
  isAdmin?: boolean;
}

/** Who a token or an API key belongs to. */
export async function whoIs(bearer: string): Promise<MediaMakeAccount> {
  const res = await fetch(`${mediamakeUrl()}/api/me`, { headers: { Authorization: `Bearer ${bearer}` }, cache: 'no-store' });
  const body = await res.json().catch(() => null);
  if (!res.ok || !body?.clientId) throw new MediaMakeError(res.status === 401 ? 'MediaMake does not know that key' : 'MediaMake could not say who signed in', res.status === 401 ? 401 : 502);
  return body;
}

/* ---------- a stored connection ---------- */

const connectionKey = (email: string) => `mm:${email.toLowerCase()}`;

export const getConnection = (email: string) => kv().get<MediaMakeConnection>(connectionKey(email));
export const saveConnection = (connection: MediaMakeConnection) => kv().set(connectionKey(connection.email), connection);
export const dropConnection = (email: string) => kv().del(connectionKey(email));

/** What a page may show of a connection: never a token or a key. */
export function connectionView(connection: MediaMakeConnection | null) {
  if (!connection) return null;
  const { email, clientId, name, tier, kind, connectedAt } = connection;
  return { email, clientId, name, tier, kind, connectedAt, ...(connection.apiKey && { keyEnd: connection.apiKey.slice(-4) }) };
}

const refreshing = new Map<string, Promise<MediaMakeConnection>>();

async function refreshed(connection: MediaMakeConnection): Promise<MediaMakeConnection> {
  if (!connection.refreshToken || !connection.redirectUri) throw new MediaMakeError('The MediaMake sign-in ran out. Sign in to /admin again', 401);
  const running = refreshing.get(connection.email);
  if (running) return running;
  const run = (async () => {
    const tokens = await tokenCall(connection.redirectUri!, { grant_type: 'refresh_token', refresh_token: connection.refreshToken! });
    const next = { ...connection, ...tokens, refreshToken: tokens.refreshToken ?? connection.refreshToken };
    await saveConnection(next);
    return next;
  })().finally(() => refreshing.delete(connection.email));
  refreshing.set(connection.email, run);
  return run;
}

/** A call to MediaMake's API as one admin, with their sign-in refreshed when it has run out. */
export async function mediamake<T>(email: string, path: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
  let connection = await getConnection(email);
  if (!connection) throw new MediaMakeError(`${email} has no MediaMake connection. They sign in to /admin to make one`, 401);
  if (connection.kind === 'oauth' && (connection.expiresAt ?? 0) < Date.now() + 60_000) connection = await refreshed(connection);
  const call = (current: MediaMakeConnection) =>
    fetch(`${mediamakeUrl()}${path}`, {
      method: init.method ?? 'GET',
      headers: { Authorization: `Bearer ${current.kind === 'apikey' ? current.apiKey : current.accessToken}`, ...(init.body !== undefined && { 'Content-Type': 'application/json' }) },
      ...(init.body !== undefined && { body: JSON.stringify(init.body) }),
      cache: 'no-store',
    });
  let res = await call(connection);
  if (res.status === 401 && connection.kind === 'oauth') res = await call(await refreshed(connection));
  const body = await res.json().catch(() => null);
  if (!res.ok) throw new MediaMakeError(body?.error || body?.message || `MediaMake answered ${res.status}`, res.status);
  return body as T;
}

/* ---------- the Cloud Library ---------- */

export interface LibraryCollection {
  slug: string;
  name: string;
  template: string;
  noun: string;
  entries: number;
  learned?: Record<string, string[]>;
  shared?: { by: string };
}
export interface LibrarySpace {
  space: { id: string; name: string; personal?: boolean; role: string };
  collections: LibraryCollection[];
}
export interface LibraryHit {
  ref: string;
  title: string;
  rev: number;
  updatedAt: string;
  facts?: Record<string, string | string[]>;
  has?: Record<string, number>;
}
export interface LibraryEntry {
  slug: string;
  collection: string;
  title: string;
  rev: number;
  fields: Record<string, unknown>;
  slots: Record<string, { sha256: string; name: string; type: string; size: number }[]>;
}
export interface LibraryFile {
  slot: string;
  name: string;
  sha256: string;
  type: string;
  contentType: string;
  url: string;
}

export const library = {
  spaces: async (email: string) => (await mediamake<{ spaces: LibrarySpace[] }>(email, '/api/library')).spaces ?? [],
  /** Every hit of a search, a page of 200 at a time. */
  async all(email: string, spaceId: string, collection: string, where: Record<string, string>): Promise<LibraryHit[]> {
    const hits: LibraryHit[] = [];
    for (let offset = 0; offset < 5000; offset += 200) {
      const params = new URLSearchParams({ space: spaceId, collection, limit: '200', offset: String(offset) });
      for (const [key, value] of Object.entries(where)) params.append('where', `${key}=${value}`);
      const page = await mediamake<{ total: number; results: LibraryHit[] }>(email, `/api/library/entries?${params}`);
      hits.push(...(page.results ?? []));
      if (hits.length >= (page.total ?? 0) || !page.results?.length) break;
    }
    return hits;
  },
  entry: async (email: string, spaceId: string, ref: string) => (await mediamake<{ entry: LibraryEntry }>(email, `/api/library/entries?${new URLSearchParams({ space: spaceId, ref })}`)).entry,
  files: async (email: string, spaceId: string, ref: string, slots: string[]) => (await mediamake<{ files: LibraryFile[] }>(email, `/api/library/files?${new URLSearchParams({ space: spaceId, ref, slots: slots.join(',') })}`)).files ?? [],
};
