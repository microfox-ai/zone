import { Redis } from '@upstash/redis';
import { promises as fs } from 'fs';
import path from 'path';

/**
 * Where the music site keeps its records: Upstash Redis when it is set up (the same one the rest of
 * the app uses), else a JSON file beside the app for local work. Values are JSON.
 *
 * The file is for a computer only. A serverless host such as Vercel gives the app no folder to write
 * in, so there the site needs Redis: `storeIsDurable()` says whether records can be kept at all.
 */
export interface KV {
  get<T>(key: string): Promise<T | null>;
  set(key: string, value: unknown, ttlSeconds?: number): Promise<void>;
  del(key: string): Promise<void>;
}

const PREFIX = 'zone-music:';

/**
 * The Redis to use, by the names it is usually given: Upstash's own, the ones Vercel's Upstash
 * integration sets (`KV_REST_API_…`), and the ones this app's workers use.
 */
function redisEnv() {
  const env = process.env;
  const pairs: [string | undefined, string | undefined][] = [
    [env.UPSTASH_REDIS_REST_URL, env.UPSTASH_REDIS_REST_TOKEN],
    [env.KV_REST_API_URL, env.KV_REST_API_TOKEN],
    [env.WORKER_UPSTASH_REDIS_REST_URL, env.WORKER_UPSTASH_REDIS_REST_TOKEN],
  ];
  const found = pairs.find(([url, token]) => url && token);
  return found ? { url: found[0]!, token: found[1]! } : null;
}

function redisKV(): KV {
  const redis = new Redis(redisEnv()!);
  return {
    get: async <T>(key: string) => ((await redis.get<T>(PREFIX + key)) ?? null) as T | null,
    set: async (key, value, ttl) => {
      if (ttl) await redis.set(PREFIX + key, value, { ex: ttl });
      else await redis.set(PREFIX + key, value);
    },
    del: async key => {
      await redis.del(PREFIX + key);
    },
  };
}

function fileKV(): KV {
  const file = path.join(process.env.ZONE_DATA_DIR || path.join(process.cwd(), '.zone-data'), 'store.json');
  type Row = { value: unknown; expires?: number };
  let queue: Promise<unknown> = Promise.resolve();
  const read = async (): Promise<Record<string, Row>> => {
    try {
      return JSON.parse(await fs.readFile(file, 'utf8'));
    } catch {
      return {};
    }
  };
  const change = (fn: (data: Record<string, Row>) => void) => {
    const next = queue.then(async () => {
      const data = await read();
      fn(data);
      await fs.mkdir(path.dirname(file), { recursive: true });
      await fs.writeFile(file, JSON.stringify(data));
    });
    queue = next.catch(() => undefined);
    return next;
  };
  return {
    get: async <T>(key: string) => {
      await queue;
      const row = (await read())[key];
      return !row || (row.expires && row.expires < Date.now()) ? null : (row.value as T);
    },
    set: (key, value, ttl) => change(data => void (data[key] = { value, ...(ttl && { expires: Date.now() + ttl * 1000 }) })),
    del: key => change(data => void delete data[key]),
  };
}

export const storeIsRedis = () => !!redisEnv();

/** Whether what is written here is still there for the next request: Redis, or a file on a real computer. */
export const storeIsDurable = () => storeIsRedis() || !!process.env.ZONE_DATA_DIR || !(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);

/** Thrown where the site is asked to keep something and has nowhere to keep it. */
export class NoStoreError extends Error {
  constructor() {
    super('This deployment has no database: set UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN (or KV_REST_API_URL and KV_REST_API_TOKEN)');
  }
}

let kvInstance: KV | undefined;
export const kv = (): KV => (kvInstance ??= storeIsRedis() ? redisKV() : fileKV());
