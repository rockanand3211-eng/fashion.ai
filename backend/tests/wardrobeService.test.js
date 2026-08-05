import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('../lib/prisma.js', () => ({
  default: {
    clothingItem: {
      findMany: vi.fn(),
    },
  },
}));

import prisma from '../lib/prisma.js';
import { getActiveClothingItems, getStalenessMs } from '../services/wardrobeService.js';

describe('getActiveClothingItems', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('queries only non-laundry items for the given user, staleness-ordered (never-worn first)', async () => {
    prisma.clothingItem.findMany.mockResolvedValue([]);

    await getActiveClothingItems('user-1');

    expect(prisma.clothingItem.findMany).toHaveBeenCalledWith({
      where: {
        userId: 'user-1',
        isLaundry: false,
      },
      orderBy: { lastWornAt: { sort: 'asc', nulls: 'first' } },
    });
  });

  it('returns whatever Prisma resolves', async () => {
    const items = [{ id: 'i1', category: 'TOP' }];
    prisma.clothingItem.findMany.mockResolvedValue(items);

    const result = await getActiveClothingItems('user-1');

    expect(result).toBe(items);
  });
});

describe('getStalenessMs', () => {
  it('returns a large finite sentinel for a never-worn item', () => {
    const staleness = getStalenessMs({ lastWornAt: null });

    expect(Number.isFinite(staleness)).toBe(true);
    expect(staleness).toBeGreaterThan(365 * 24 * 60 * 60 * 1000); // more than a year
  });

  it('returns the actual elapsed time for a previously-worn item', () => {
    const twoDaysAgo = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString();

    const staleness = getStalenessMs({ lastWornAt: twoDaysAgo });

    expect(staleness).toBeGreaterThan(1.9 * 24 * 60 * 60 * 1000);
    expect(staleness).toBeLessThan(2.1 * 24 * 60 * 60 * 1000);
  });

  it('ranks a never-worn item as staler than a recently-worn one', () => {
    const neverWorn = getStalenessMs({ lastWornAt: null });
    const recentlyWorn = getStalenessMs({ lastWornAt: new Date().toISOString() });

    expect(neverWorn).toBeGreaterThan(recentlyWorn);
  });
});
