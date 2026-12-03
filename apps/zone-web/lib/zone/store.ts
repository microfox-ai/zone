import { Redis } from '@upstash/redis';
import { promises as fs } from 'fs';
import path from 'path';

/**
 * Where the music site keeps its records: Upstash Redis when it is set up (the same one the rest of
 * the app uses), else a JSON file beside the app for local work. Values are JSON.
 */
export interface KV {
  get<T>(key: string): Promise<T | null>;
  set(key: string, value: unknown, ttlSeconds?: number): Promise<void>;
  del(key: string): Promise<void>;
}

const PREFIX = 'zone-music:';

function redisKV(): KV {
  const redis = new Redis({ url: process.env.UPSTASH_REDIS_REST_URL!, token: process.env.UPSTASH_REDIS_REST_TOKEN! });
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

export const storeIsRedis = () => !!(process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN);

let kvInstance: KV | undefined;
export const kv = (): KV => (kvInstance ??= storeIsRedis() ? redisKV() : fileKV());
