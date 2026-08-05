import Redis from 'ioredis';

// Reuse a single connection across module reloads (nodemon), same pattern as lib/prisma.js.
const globalForRedis = globalThis;

const redis =
  globalForRedis.__redis ??
  new Redis(process.env.REDIS_URL || 'redis://localhost:6379', {
    lazyConnect: true,
    maxRetriesPerRequest: 1,
  });

redis.on('error', (err) => {
  console.error('[Redis] connection error:', err.message);
});

if (process.env.NODE_ENV !== 'production') {
  globalForRedis.__redis = redis;
}

export default redis;
