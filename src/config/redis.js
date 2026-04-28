const Redis = require('ioredis');

let redis = null;

/**
 * Initialize Redis client with graceful fallback.
 * If Redis is unavailable, the app continues without caching.
 */
const initRedis = () => {
  try {
    redis = new Redis(process.env.REDIS_URL || 'redis://localhost:6379', {
      maxRetriesPerRequest: 3,
      retryStrategy(times) {
        if (times > 3) {
          console.warn('[Redis] Max retries reached. Disabling Redis caching.');
          return null; // Stop retrying
        }
        return Math.min(times * 200, 2000);
      },
      lazyConnect: true,
    });

    redis.on('connect', () => {
      console.log('[Redis] Connected successfully');
    });

    redis.on('error', (err) => {
      console.warn('[Redis] Connection error:', err.message);
    });

    redis.connect().catch((err) => {
      console.warn('[Redis] Initial connection failed:', err.message);
      redis = null;
    });
  } catch (err) {
    console.warn('[Redis] Failed to initialize:', err.message);
    redis = null;
  }
};

/**
 * Get cached value by key.
 * @param {string} key
 * @returns {Promise<string|null>}
 */
const getCache = async (key) => {
  if (!redis) return null;
  try {
    const value = await redis.get(key);
    return value ? JSON.parse(value) : null;
  } catch (err) {
    console.warn('[Redis] GET error:', err.message);
    return null;
  }
};

/**
 * Set cached value with TTL.
 * @param {string} key
 * @param {*} value
 * @param {number} ttl - Time to live in seconds (default: 60)
 */
const setCache = async (key, value, ttl = 60) => {
  if (!redis) return;
  try {
    await redis.set(key, JSON.stringify(value), 'EX', ttl);
  } catch (err) {
    console.warn('[Redis] SET error:', err.message);
  }
};

/**
 * Delete cached keys by pattern.
 * @param {string} pattern - Key pattern (e.g., 'live:teacher-id:*')
 */
const flushPattern = async (pattern) => {
  if (!redis) return;
  try {
    const keys = await redis.keys(pattern);
    if (keys.length > 0) {
      await redis.del(...keys);
    }
  } catch (err) {
    console.warn('[Redis] FLUSH error:', err.message);
  }
};

module.exports = { initRedis, getCache, setCache, flushPattern };
