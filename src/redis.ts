import Redis from 'ioredis';
import { config } from './config';

export const redis = new Redis(config.redisUrl, {
  maxRetriesPerRequest: 3,
  retryStrategy(times) {
    if (times > 5) return null;
    return Math.min(times * 200, 2000);
  },
  lazyConnect: true,
});

redis.on('error', (err) => {
  console.error('[Redis] Connection error:', err.message);
});

const CACHE_TTL = 3600; // 1 hour

export async function getCachedUrl(code: string): Promise<string | null> {
  try {
    return await redis.get(`link:${code}`);
  } catch {
    return null;
  }
}

export async function setCachedUrl(code: string, url: string): Promise<void> {
  try {
    await redis.set(`link:${code}`, url, 'EX', CACHE_TTL);
  } catch {
    // Redis failure is non-fatal
  }
}

export async function invalidateCache(code: string): Promise<void> {
  try {
    await redis.del(`link:${code}`);
  } catch {
    // non-fatal
  }
}
