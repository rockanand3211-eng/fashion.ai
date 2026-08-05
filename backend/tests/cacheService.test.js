import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('../lib/redis.js', () => ({
  default: {
    get: vi.fn(),
    set: vi.fn(),
  },
}));

import redis from '../lib/redis.js';
import { buildStylistCacheKey, getCachedOutfit, setCachedOutfit } from '../services/cacheService.js';

describe('buildStylistCacheKey', () => {
  it('builds a user_id:event:weather key', () => {
    expect(buildStylistCacheKey('user-1', 'office', 'MILD')).toBe('user-1:office:MILD');
  });
});

describe('getCachedOutfit', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns the parsed value on a cache hit', async () => {
    const cached = { selected_items: { top_id: 't1', bottom_id: 'b1', footwear_id: 'f1' }, styling_reasoning: 'x' };
    redis.get.mockResolvedValue(JSON.stringify(cached));

    const result = await getCachedOutfit('some-key');

    expect(result).toEqual(cached);
  });

  it('returns null on a cache miss', async () => {
    redis.get.mockResolvedValue(null);

    const result = await getCachedOutfit('some-key');

    expect(result).toBeNull();
  });

  it('fails open (returns null) if Redis errors', async () => {
    redis.get.mockRejectedValue(new Error('connection refused'));

    const result = await getCachedOutfit('some-key');

    expect(result).toBeNull();
  });
});

describe('setCachedOutfit', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('stores the JSON-serialized value with a 12h TTL by default', async () => {
    redis.set.mockResolvedValue('OK');

    await setCachedOutfit('some-key', { a: 1 });

    expect(redis.set).toHaveBeenCalledWith('some-key', JSON.stringify({ a: 1 }), 'EX', 12 * 60 * 60);
  });

  it('does not throw if Redis errors (fails open)', async () => {
    redis.set.mockRejectedValue(new Error('connection refused'));

    await expect(setCachedOutfit('some-key', { a: 1 })).resolves.toBeUndefined();
  });
});
