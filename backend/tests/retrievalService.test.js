import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('../lib/prisma.js', () => ({
  default: {
    clothingItem: {
      findMany: vi.fn(),
    },
  },
}));

import prisma from '../lib/prisma.js';
import { getRetrievalCandidates } from '../services/retrievalService.js';

function item(overrides) {
  return {
    id: 'id',
    userId: 'user-1',
    category: 'Top',
    subCategory: 'T-Shirt',
    dominantColors: ['black'],
    formalityScore: 3,
    warmthRating: 2,
    lastWornAt: null,
    isLaundry: false,
    imageUrl: 'https://example.com/img.jpg',
    ...overrides,
  };
}

function daysAgo(days) {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
}

describe('getRetrievalCandidates', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('throws on an unsupported weather condition', async () => {
    await expect(getRetrievalCandidates('user-1', 'TORNADO')).rejects.toThrow(
      'Unsupported weather_condition: TORNADO'
    );
  });

  it('throws when userId is missing', async () => {
    await expect(getRetrievalCandidates(undefined, 'MILD')).rejects.toThrow('userId is required');
  });

  it('passes the correct warmth range, laundry exclusion, and ordering to Prisma for the given weather', async () => {
    prisma.clothingItem.findMany.mockResolvedValue([]);

    await getRetrievalCandidates('user-1', 'HOT');

    expect(prisma.clothingItem.findMany).toHaveBeenCalledWith({
      where: {
        userId: 'user-1',
        isLaundry: false,
        category: { in: ['Top', 'Bottom', 'Footwear'] },
        warmthRating: { gte: 1, lte: 2 },
      },
      orderBy: { lastWornAt: { sort: 'asc', nulls: 'first' } },
    });
  });

  it('returns no candidates when a required slot is missing entirely', async () => {
    prisma.clothingItem.findMany.mockResolvedValue([
      item({ id: 't1', category: 'Top' }),
      item({ id: 'b1', category: 'Bottom' }),
      // no Footwear items
    ]);

    const candidates = await getRetrievalCandidates('user-1', 'MILD');

    expect(candidates).toEqual([]);
  });

  it('only combines items whose formality_score is within tolerance', async () => {
    prisma.clothingItem.findMany.mockResolvedValue([
      item({ id: 't1', category: 'Top', formalityScore: 2 }),
      item({ id: 't2', category: 'Top', formalityScore: 9 }),
      item({ id: 'b1', category: 'Bottom', formalityScore: 3 }),
      item({ id: 'f1', category: 'Footwear', formalityScore: 8 }),
    ]);

    const candidates = await getRetrievalCandidates('user-1', 'MILD');

    // t1 (2) is within tolerance of b1 (3) but not f1 (8); t2 (9) is within
    // tolerance of f1 (8) but not b1 (3) — no valid 3-piece combo either way.
    expect(candidates).toEqual([]);
  });

  it('combines items within the formality tolerance band', async () => {
    prisma.clothingItem.findMany.mockResolvedValue([
      item({ id: 't1', category: 'Top', formalityScore: 5 }),
      item({ id: 'b1', category: 'Bottom', formalityScore: 6 }),
      item({ id: 'f1', category: 'Footwear', formalityScore: 4 }),
    ]);

    const candidates = await getRetrievalCandidates('user-1', 'MILD');

    expect(candidates).toHaveLength(1);
    expect(candidates[0].items.map((i) => i.id)).toEqual(['t1', 'b1', 'f1']);
  });

  it('orders valid combinations by combined staleness, descending, and caps at limit', async () => {
    prisma.clothingItem.findMany.mockResolvedValue([
      item({ id: 't-recent', category: 'Top', lastWornAt: daysAgo(1) }),
      item({ id: 't-stale', category: 'Top', lastWornAt: null }), // never worn = maximally stale
      item({ id: 'b1', category: 'Bottom', lastWornAt: daysAgo(5) }),
      item({ id: 'f1', category: 'Footwear', lastWornAt: daysAgo(2) }),
    ]);

    const candidates = await getRetrievalCandidates('user-1', 'MILD', { limit: 1 });

    expect(candidates).toHaveLength(1);
    expect(candidates[0].items.map((i) => i.id)).toEqual(['t-stale', 'b1', 'f1']);
    expect(candidates[0].combinationId).toBe('combo-0');
  });
});
