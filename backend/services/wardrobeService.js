import prisma from '../lib/prisma.js';

/**
 * All of a user's wardrobe items available to style with right now —
 * excludes anything sitting in the laundry. Ordered so items that have gone
 * the longest without being worn (or have never been worn at all) surface
 * first — never-worn items sort ahead of everything via `nulls: 'first'`.
 */
export async function getActiveClothingItems(userId) {
  return prisma.clothingItem.findMany({
    where: {
      userId,
      isLaundry: false,
    },
    orderBy: { lastWornAt: { sort: 'asc', nulls: 'first' } },
  });
}

// A finite (not Infinity) "never worn" sentinel — big enough to always
// outrank any real elapsed time, but finite so summing/subtracting several
// items' staleness (e.g. when scoring a combination) never produces NaN.
const NEVER_WORN_STALENESS_MS = 10 * 365 * 24 * 60 * 60 * 1000; // 10 years

/**
 * How long (in ms) an item has gone unworn — never-worn items (lastWornAt
 * is null) are treated as maximally stale so they're prioritized first.
 */
export function getStalenessMs(item) {
  return item.lastWornAt ? Date.now() - new Date(item.lastWornAt).getTime() : NEVER_WORN_STALENESS_MS;
}
