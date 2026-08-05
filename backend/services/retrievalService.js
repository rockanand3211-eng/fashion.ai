import prisma from '../lib/prisma.js';
import { getStalenessMs } from './wardrobeService.js';

/**
 * Acceptable clothing warmth_rating range (1 lightest - 5 warmest) per weather
 * condition. Items outside the range are considered weather-incompatible.
 */
export const WEATHER_WARMTH_RANGES = {
  HOT: [1, 2],
  MILD: [2, 3],
  COLD: [3, 5],
  RAINY: [2, 4],
  SNOW: [4, 5],
};

const CORE_SLOTS = ['Top', 'Bottom', 'Footwear'];

// Max allowed gap between two items' formality_score (1-10) for them to be
// considered compatible in the same outfit — keeps a black-tie item from
// pairing with a gym-casual one.
const FORMALITY_TOLERANCE = 2;

function isFormalityCompatible(a, b) {
  return Math.abs(a.formalityScore - b.formalityScore) <= FORMALITY_TOLERANCE;
}

/**
 * Deterministic retrieval stage for the recommendation engine: fetches a
 * user's active (non-laundry) wardrobe, discards items whose warmth rating
 * doesn't suit the given weather condition, and assembles every valid
 * Top+Bottom+Footwear combination (matched on formality_score so an outfit
 * isn't half black-tie, half gym wear). Combinations are ordered by combined
 * staleness (derived from lastWornAt — never-worn items count as maximally
 * stale), descending, so items that have sat unworn the longest surface
 * first.
 *
 * @param {string} userId
 * @param {string} weatherCondition - one of WEATHER_WARMTH_RANGES keys
 * @param {{limit?: number}} [options]
 * @returns {Promise<Array<{combinationId: string, formalityScore: number, combinedStalenessMs: number, items: object[]}>>}
 */
export async function getRetrievalCandidates(userId, weatherCondition, { limit = 20 } = {}) {
  if (!userId) {
    throw new Error('userId is required');
  }

  const warmthRange = WEATHER_WARMTH_RANGES[weatherCondition];
  if (!warmthRange) {
    throw new Error(`Unsupported weather_condition: ${weatherCondition}`);
  }
  const [minWarmth, maxWarmth] = warmthRange;

  const items = await prisma.clothingItem.findMany({
    where: {
      userId,
      isLaundry: false,
      category: { in: CORE_SLOTS },
      warmthRating: { gte: minWarmth, lte: maxWarmth },
    },
    orderBy: { lastWornAt: { sort: 'asc', nulls: 'first' } },
  });

  const bySlot = Object.fromEntries(
    CORE_SLOTS.map((slot) => [slot, items.filter((item) => item.category === slot)])
  );

  const isMissingASlot = CORE_SLOTS.some((slot) => bySlot[slot].length === 0);
  if (isMissingASlot) {
    return [];
  }

  const combinations = [];
  for (const top of bySlot.Top) {
    for (const bottom of bySlot.Bottom) {
      if (!isFormalityCompatible(top, bottom)) continue;
      for (const footwear of bySlot.Footwear) {
        if (!isFormalityCompatible(top, footwear)) continue;
        combinations.push({
          formalityScore: top.formalityScore,
          combinedStalenessMs: getStalenessMs(top) + getStalenessMs(bottom) + getStalenessMs(footwear),
          items: [top, bottom, footwear],
        });
      }
    }
  }

  combinations.sort((a, b) => b.combinedStalenessMs - a.combinedStalenessMs);

  return combinations.slice(0, limit).map((combo, index) => ({
    combinationId: `combo-${index}`,
    ...combo,
  }));
}
