import redis from '../lib/redis.js';

const STYLIST_CACHE_TTL_SECONDS = 12 * 60 * 60; // 12 hours

export function buildStylistCacheKey(userId, event, weather) {
  return `${userId}:${event}:${weather}`;
}

/**
 * Cache reads/writes fail open — a Redis outage should degrade to always
 * calling Claude, not break the stylist endpoint.
 */
export async function getCachedOutfit(key) {
  try {
    const raw = await redis.get(key);
    return raw ? JSON.parse(raw) : null;
  } catch (err) {
    console.error('[Cache] get failed:', err.message);
    return null;
  }
}

export async function setCachedOutfit(key, value, ttlSeconds = STYLIST_CACHE_TTL_SECONDS) {
  try {
    await redis.set(key, JSON.stringify(value), 'EX', ttlSeconds);
  } catch (err) {
    console.error('[Cache] set failed:', err.message);
  }
}
