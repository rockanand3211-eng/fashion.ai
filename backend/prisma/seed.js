/**
 * Populates the live Postgres database with synthetic demo data — reuses
 * the Task 1 generator (scripts/seedWardrobe.js) but adapts it to the real
 * production schema:
 *  - warmthRating is rescaled from the generator's 1-10 scale down to the
 *    production ClothingItem's 1-5 scale (WEATHER_WARMTH_RANGES in
 *    retrievalService.js assumes 1-5 — seeding 1-10 values would silently
 *    make those items unmatchable by any weather condition).
 *  - each item gets a real, working placeholder imageUrl (picsum.photos),
 *    since the production column is required and non-null.
 *  - user profiles get a synthesized rawVisionData blob shaped like a real
 *    Vision extraction, since this data isn't coming from an actual photo.
 *
 * Idempotent: re-running upserts demo users by email and skips re-seeding
 * ClothingItem rows for any user that already has some.
 *
 * Run via: npx prisma db seed
 */
import prisma from '../lib/prisma.js';
import { generateWardrobe, generateUserProfiles } from '../scripts/seedWardrobe.js';
import { groupByCategory } from '../services/recommendationService.js';
import { WARDROBE_CATEGORIES } from '../schemas/seedDataSchemas.js';

const DEMO_USER_COUNT = 3;
// Per category, not total — generateWardrobe() returns items grouped by
// category, so naive sequential slicing of the flat array would starve
// later categories for a given user. Each user gets this many Top, Bottom,
// Outerwear, and Footwear items (so ~24 total, well above the "at least one
// per required slot" floor every pipeline needs).
const ITEMS_PER_CATEGORY_PER_USER = 6;

function rescaleWarmth(warmthRating1to10) {
  return Math.max(1, Math.min(5, Math.round(warmthRating1to10 / 2)));
}

function placeholderImageUrl(itemId) {
  return `https://picsum.photos/seed/${itemId}/400/600`;
}

function synthesizeRawVisionData(profile) {
  return {
    bodyShape: profile.bodySilhouette,
    skinUndertone: profile.skinUndertone,
    recommendedColorPalette: profile.stylePreferences.includes('quiet-luxury')
      ? ['Cream', 'Camel', 'Charcoal']
      : ['Navy', 'White', 'Olive'],
    silhouetteNotes: `Synthetic seed profile — ${profile.bodySilhouette} silhouette, ${profile.skinUndertone.toLowerCase()} undertone.`,
    fitRecommendations: {
      tops: 'Structured shoulders with a defined waist.',
      bottoms: 'Mid-to-high rise, straight or tapered leg.',
    },
  };
}

async function seedUser(userProfileSeed, wardrobeSlice, index) {
  const email = `demo${index + 1}@klosetly.ai`;

  const user = await prisma.user.upsert({
    where: { email },
    update: {},
    create: { email, displayName: `Demo User ${index + 1}` },
  });

  const rawVisionData = synthesizeRawVisionData(userProfileSeed);
  await prisma.userProfile.upsert({
    where: { userId: user.id },
    update: {
      bodySilhouette: userProfileSeed.bodySilhouette,
      skinUndertone: userProfileSeed.skinUndertone,
      location: `${userProfileSeed.climateLocation.city}, ${userProfileSeed.climateLocation.country}`,
      colorPalette: rawVisionData.recommendedColorPalette,
      rawVisionData,
    },
    create: {
      userId: user.id,
      bodySilhouette: userProfileSeed.bodySilhouette,
      skinUndertone: userProfileSeed.skinUndertone,
      location: `${userProfileSeed.climateLocation.city}, ${userProfileSeed.climateLocation.country}`,
      colorPalette: rawVisionData.recommendedColorPalette,
      rawVisionData,
    },
  });

  const existingItemCount = await prisma.clothingItem.count({ where: { userId: user.id } });
  if (existingItemCount > 0) {
    console.log(`  [skip] ${email} already has ${existingItemCount} ClothingItem rows`);
    return { user, itemsCreated: 0 };
  }

  const { count } = await prisma.clothingItem.createMany({
    data: wardrobeSlice.map((item) => ({
      userId: user.id,
      name: item.name,
      category: item.category,
      subCategory: item.subCategory,
      silhouette: item.silhouette,
      dominantColors: item.dominantColors,
      formalityScore: item.formalityScore,
      warmthRating: rescaleWarmth(item.warmthRating),
      imageUrl: placeholderImageUrl(item.id),
    })),
  });

  return { user, itemsCreated: count };
}

async function main() {
  console.log(
    `Seeding ${DEMO_USER_COUNT} demo users with ${ITEMS_PER_CATEGORY_PER_USER} items per category each...`
  );

  const userProfiles = generateUserProfiles(DEMO_USER_COUNT);
  const wardrobe = generateWardrobe(DEMO_USER_COUNT * ITEMS_PER_CATEGORY_PER_USER);
  const wardrobeByCategory = groupByCategory(wardrobe);

  for (let i = 0; i < DEMO_USER_COUNT; i++) {
    const start = i * ITEMS_PER_CATEGORY_PER_USER;
    const end = start + ITEMS_PER_CATEGORY_PER_USER;
    const slice = WARDROBE_CATEGORIES.flatMap((category) => wardrobeByCategory[category].slice(start, end));

    const { user, itemsCreated } = await seedUser(userProfiles[i], slice, i);
    console.log(`  [ok] ${user.email} — ${itemsCreated} ClothingItem rows created`);
  }

  console.log('Seeding complete.');
}

main()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
