import Redis from 'ioredis';
import { env } from './env.js';

const REPORT_KEY_PREFIX = 'sweety:reports';
let cacheClient = null;
let loggedConnectionError = false;

/**
 * A small Redis client used only for report caching.
 * It returns null when REDIS_URL is not configured.
 *
 * `enableOfflineQueue: false` means cache calls fail immediately instead of
 * hanging when Redis is down. Every cache helper catches those errors, so the
 * API continues to work with PostgreSQL as the source of truth.
 */
export function getCacheClient() {
  if (!env.redisUrl || !env.reportCacheEnabled) return null;

  if (!cacheClient) {
    cacheClient = new Redis(env.redisUrl, {
      maxRetriesPerRequest: 2,
      connectTimeout: 2000,
      commandTimeout: 1000,
      retryStrategy: (attempt) => Math.min(attempt * 250, 3000),
    });

    cacheClient.on('error', (error) => {
      if (!loggedConnectionError) {
        console.warn(
          `Redis cache unavailable (${error.message}). Reports will be calculated from PostgreSQL.`
        );
        loggedConnectionError = true;
      }
    });

    cacheClient.on('ready', () => {
      loggedConnectionError = false;
    });
  }

  return cacheClient;
}

/**
 * BullMQ needs its own connection with `maxRetriesPerRequest: null`.
 * Each caller gets a new client so blocking worker connections never interfere
 * with normal queue or cache calls.
 */
export function createRedisConnection(name = 'sweety') {
  if (!env.redisUrl) {
    throw new Error('REDIS_URL is not configured.');
  }

  return new Redis(env.redisUrl, {
    maxRetriesPerRequest: null,
    enableReadyCheck: false,
    connectionName: name,
  });
}

export function reportCacheKey(userId, reportType, startDate, endDate) {
  return `${REPORT_KEY_PREFIX}:user:${userId}:${reportType}:${startDate}:${endDate}`;
}

export async function getCachedReport(key) {
  const client = getCacheClient();
  if (!client) return null;

  try {
    const cached = await client.get(key);
    return cached ? JSON.parse(cached) : null;
  } catch {
    return null;
  }
}

export async function setCachedReport(key, value) {
  const client = getCacheClient();
  if (!client) return;

  try {
    await client.set(
      key,
      JSON.stringify(value),
      'EX',
      Math.max(1, env.reportCacheTtlSeconds)
    );
  } catch {
    // Caching is an optimisation only; a Redis failure must not fail the request.
  }
}

async function deleteKeysByPattern(pattern) {
  const client = getCacheClient();
  if (!client) return 0;

  let deleted = 0;
  let cursor = '0';

  try {
    do {
      const [nextCursor, keys] = await client.scan(
        cursor,
        'MATCH',
        pattern,
        'COUNT',
        100
      );
      cursor = nextCursor;

      if (keys.length > 0) {
        deleted += await client.del(...keys);
      }
    } while (cursor !== '0');
  } catch {
    return deleted;
  }

  return deleted;
}

/**
 * A reading change can affect any daily, month-to-date or previous-month
 * report for that user, so we clear that user's whole report namespace.
 * SCAN is used instead of KEYS so Redis is not blocked on large databases.
 */
export async function invalidateUserReportCache(userId) {
  return deleteKeysByPattern(`${REPORT_KEY_PREFIX}:user:${userId}:*`);
}

export async function clearReportCache() {
  return deleteKeysByPattern(`${REPORT_KEY_PREFIX}:*`);
}

export async function isRedisAvailable() {
  const client = getCacheClient();
  if (!client) return false;

  try {
    return (await client.ping()) === 'PONG';
  } catch {
    return false;
  }
}

export async function closeCacheConnection() {
  if (!cacheClient) return;

  try {
    await cacheClient.quit();
  } catch {
    cacheClient.disconnect();
  } finally {
    cacheClient = null;
  }
}
