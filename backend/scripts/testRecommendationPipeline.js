/**
 * Standalone end-to-end smoke test for the seed generator + ReAct
 * recommendation pipeline. Run with: node scripts/testRecommendationPipeline.js
 *
 * Exercises two things:
 *  1. Deterministic path (no AI call): seed generation + hard weather
 *     filtering + silhouette rule + post-validation, using a hand-built
 *     fake AI response. This always passes offline.
 *  2. Live path: an actual call through lib/aiProvider.js using whichever
 *     AI_PROVIDER/API key is configured. If no real key is set, this is
 *     expected to fail at the provider's auth boundary — that failure is
 *     reported, not swallowed, so you can see the request shape is right.
 */
import dotenv from 'dotenv';
import { generateWardrobe, generateUserProfiles } from './seedWardrobe.js';
import {
  applyHardConstraints,
  groupByCategory,
  postValidateOutfit,
  generateStyledOutfit,
  HOT_TEMP_THRESHOLD_C,
} from '../services/recommendationService.js';
import { RecommendationResponseSchema } from '../schemas/recommendationSchemas.js';

dotenv.config();

function logStep(title) {
  console.log(`\n--- ${title} ---`);
}

function assert(condition, message) {
  if (!condition) {
    throw new Error(`Assertion failed: ${message}`);
  }
  console.log(`  ok: ${message}`);
}

async function runDeterministicCheck() {
  logStep('1. Seed generation');
  const wardrobe = generateWardrobe(30);
  const [userProfile] = generateUserProfiles(1);
  assert(wardrobe.length >= 100, `generated ${wardrobe.length} wardrobe items (>= 100)`);
  assert(!!userProfile.bodySilhouette, 'mock user profile has a bodySilhouette');

  logStep('2. Hard weather constraint');
  const weather = { ambientTempC: HOT_TEMP_THRESHOLD_C + 5, condition: 'sunny' };
  const filtered = applyHardConstraints(wardrobe, weather);
  const heavyOuterwearLeaked = filtered.some((item) => item.category === 'Outerwear' && item.warmthRating > 6);
  assert(!heavyOuterwearLeaked, 'no heavy outerwear (warmthRating > 6) survives filtering on a hot day');

  logStep('3. Candidate pool + fake structured AI response');
  const byCategory = groupByCategory(filtered);
  const top = byCategory.Top?.[0];
  const bottom = byCategory.Bottom?.find((b) => b.silhouette !== 'Oversized' && b.silhouette !== 'Boxy') ?? byCategory.Bottom?.[0];
  const footwear = byCategory.Footwear?.[0];
  assert(!!(top && bottom && footwear), 'candidate pool has at least one Top, Bottom, and Footwear');

  const fakeAiResponse = {
    selectedOutfit: { topId: top.id, bottomId: bottom.id, outerwearId: null, footwearId: footwear.id },
    stylingRationale: `A ${top.silhouette.toLowerCase()} ${top.subCategory.toLowerCase()} with ${bottom.subCategory.toLowerCase()} suits a ${userProfile.bodySilhouette} silhouette in ${weather.ambientTempC}°C weather.`,
    missingPieceRecommendation: { itemType: 'sunglasses', reason: 'Adds polish and UV protection for a hot day.' },
  };

  const parsed = RecommendationResponseSchema.safeParse(fakeAiResponse);
  assert(parsed.success, 'fake AI response conforms to RecommendationResponseSchema');

  const wardrobeById = new Map(wardrobe.map((item) => [item.id, item]));
  const violations = postValidateOutfit(fakeAiResponse.selectedOutfit, wardrobeById, weather);
  assert(violations.length === 0, `post-validation passes with no violations (got: ${JSON.stringify(violations)})`);

  console.log('\nDeterministic pipeline check: PASSED');
  return { wardrobe, userProfile, weather };
}

async function runLiveCheck({ wardrobe, userProfile, weather }) {
  logStep('4. Live AI provider call (informational — expected to fail without a real API key)');
  console.log(`  AI_PROVIDER=${process.env.AI_PROVIDER || 'gemini (default)'}`);

  try {
    const result = await generateStyledOutfit({ userProfile, weather, wardrobe });
    if (result.success) {
      console.log('  Live call succeeded:', JSON.stringify(result.data, null, 2));
    } else {
      console.log('  Live call reached the pipeline but returned a handled failure:', result.error);
      if (result.details) console.log('  details:', JSON.stringify(result.details, null, 2));
    }
  } catch (err) {
    console.log(`  Live call failed (expected without a real API key): ${err.message}`);
  }
}

async function main() {
  const context = await runDeterministicCheck();
  await runLiveCheck(context);
  console.log('\nAll checks complete.');
}

main().catch((err) => {
  console.error('\nSmoke test FAILED:', err);
  process.exitCode = 1;
});
