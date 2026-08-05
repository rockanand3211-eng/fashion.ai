import { generateStructuredContent } from '../lib/aiProvider.js';
import { RecommendationResponseSchema } from '../schemas/recommendationSchemas.js';

// --- Hard weather constraint ------------------------------------------------

// "High ambient temperature" threshold above which heavy outerwear is
// excluded outright. 24°C (~75°F) is the point past which a jacket reads as
// unnecessary for most people — tune here if that assumption is wrong for a
// given climate.
export const HOT_TEMP_THRESHOLD_C = 24;
export const HEAVY_OUTERWEAR_WARMTH_THRESHOLD = 6;

/**
 * Hard weather pre-filter: on a hot day, heavy outerwear (warmthRating > 6)
 * is excluded from the candidate pool outright — the AI never even sees it,
 * so it can't be talked into recommending a parka in July.
 */
export function filterByWeatherConstraints(items, ambientTempC) {
  const isHot = ambientTempC >= HOT_TEMP_THRESHOLD_C;
  if (!isHot) return items;

  return items.filter(
    (item) => !(item.category === 'Outerwear' && item.warmthRating > HEAVY_OUTERWEAR_WARMTH_THRESHOLD)
  );
}

// --- Silhouette matching -----------------------------------------------------

// Two "voluminous" silhouettes worn together (e.g. an oversized top over
// boxy trousers) read as shapeless rather than intentionally relaxed — this
// is the "contradictory silhouette overlap" the spec calls out. Everything
// else (fitted+fitted, fitted+relaxed, relaxed+fitted) is considered a
// balanced pairing, including the classic "fitted top, wide-leg bottom" look.
const VOLUMINOUS_SILHOUETTES = new Set(['Oversized', 'Boxy']);

export function isSilhouetteCompatible(topSilhouette, bottomSilhouette) {
  return !(VOLUMINOUS_SILHOUETTES.has(topSilhouette) && VOLUMINOUS_SILHOUETTES.has(bottomSilhouette));
}

// --- Candidate pool assembly --------------------------------------------------

export function groupByCategory(items) {
  return items.reduce((acc, item) => {
    (acc[item.category] ??= []).push(item);
    return acc;
  }, {});
}

/** Applies every hard (deterministic) constraint before the AI ever sees the wardrobe. */
export function applyHardConstraints(wardrobe, weather) {
  return filterByWeatherConstraints(wardrobe, weather.ambientTempC);
}

// --- ReAct-style structured prompt -------------------------------------------

function summarizeItem(item) {
  return {
    id: item.id,
    name: item.name,
    category: item.category,
    subCategory: item.subCategory,
    dominantColors: item.dominantColors,
    formalityScore: item.formalityScore,
    warmthRating: item.warmthRating,
    silhouette: item.silhouette,
    texture: item.texture,
  };
}

function buildReActStylingPrompt({ userProfile, weather, candidatesByCategory }) {
  const { bodySilhouette } = userProfile;

  const summarizedCandidates = Object.fromEntries(
    Object.entries(candidatesByCategory).map(([category, items]) => [category, items.map(summarizeItem)])
  );

  return [
    'You are an expert AI fashion stylist. Work through this task using an explicit ' +
      'Thought -> Action -> Observation reasoning loop before giving your final answer:',
    '',
    'Thought 1: Consider the weather and which candidate items are appropriate for it ' +
      '(heavy outerwear has already been excluded from the candidates below if the weather is hot).',
    'Action 1: Narrow the Top/Bottom/Footwear/Outerwear candidates to weather-appropriate options.',
    'Observation 1: Note which items remain viable.',
    '',
    'Thought 2: Evaluate color harmony across the remaining Top/Bottom/Footwear/Outerwear candidates ' +
      `— consider the user's skin undertone (${userProfile.skinUndertone}) when judging which colors flatter them.`,
    'Action 2: Shortlist combinations with strong color harmony.',
    'Observation 2: Note which combinations look cohesive.',
    '',
    'Thought 3: Evaluate silhouette matching for the shortlist — proportions should complement the ' +
      `user's body silhouette (${bodySilhouette}), and avoid pairing two voluminous silhouettes ` +
      '(e.g. Oversized/Boxy top with an Oversized/Boxy bottom), which reads as shapeless rather than intentional.',
    'Action 3: Select the single best Top + Bottom + Footwear (+ optional Outerwear) combination.',
    'Observation 3: Confirm the final pick satisfies weather, color harmony, and silhouette matching.',
    '',
    'Thought 4: Decide if a missing piece (accessory, layer, or accent) would elevate this exact outfit.',
    '',
    `User profile: bodySilhouette=${bodySilhouette}, skinUndertone=${userProfile.skinUndertone}, ` +
      `stylePreferences=${JSON.stringify(userProfile.stylePreferences ?? [])}.`,
    `Weather: ambientTempC=${weather.ambientTempC}${weather.condition ? `, condition=${weather.condition}` : ''}.`,
    '',
    'Candidate wardrobe (already weather-filtered), grouped by category, as JSON:',
    JSON.stringify(summarizedCandidates, null, 2),
    '',
    'Now give your final answer: pick exactly one item id for topId, bottomId, and footwearId from the ' +
      'candidates above (outerwearId may be null if none suits the look), write a human-like stylingRationale ' +
      "explaining the choice in terms of the user's body shape and the weather, and suggest one " +
      'missingPieceRecommendation (itemType + reason) that would elevate the outfit.',
  ].join('\n');
}

const RECOMMENDATION_JSON_SCHEMA = {
  type: 'object',
  properties: {
    selectedOutfit: {
      type: 'object',
      properties: {
        topId: { type: 'string', description: 'id of the chosen Top candidate' },
        bottomId: { type: 'string', description: 'id of the chosen Bottom candidate' },
        outerwearId: { type: 'string', nullable: true, description: 'id of the chosen Outerwear candidate, or null' },
        footwearId: { type: 'string', description: 'id of the chosen Footwear candidate' },
      },
      required: ['topId', 'bottomId', 'outerwearId', 'footwearId'],
    },
    stylingRationale: {
      type: 'string',
      description: 'Human-like explanation of why these pieces work together based on body shape and weather.',
    },
    missingPieceRecommendation: {
      type: 'object',
      properties: {
        itemType: { type: 'string' },
        reason: { type: 'string', description: 'Why adding this item would elevate the outfit.' },
      },
      required: ['itemType', 'reason'],
    },
  },
  required: ['selectedOutfit', 'stylingRationale', 'missingPieceRecommendation'],
};

// --- Post-validation ----------------------------------------------------------

/**
 * Re-checks the AI's actual picks against the same hard constraints used to
 * build the candidate pool — defense in depth against the model ignoring
 * instructions. Returns every violation found (empty array = valid).
 */
export function postValidateOutfit(selectedOutfit, wardrobeById, weather) {
  const violations = [];

  const top = wardrobeById.get(selectedOutfit.topId);
  const bottom = wardrobeById.get(selectedOutfit.bottomId);
  const footwear = wardrobeById.get(selectedOutfit.footwearId);
  const outerwear = selectedOutfit.outerwearId ? wardrobeById.get(selectedOutfit.outerwearId) : null;

  if (!top || top.category !== 'Top') violations.push(`topId "${selectedOutfit.topId}" is not a valid Top item`);
  if (!bottom || bottom.category !== 'Bottom')
    violations.push(`bottomId "${selectedOutfit.bottomId}" is not a valid Bottom item`);
  if (!footwear || footwear.category !== 'Footwear')
    violations.push(`footwearId "${selectedOutfit.footwearId}" is not a valid Footwear item`);
  if (selectedOutfit.outerwearId && (!outerwear || outerwear.category !== 'Outerwear')) {
    violations.push(`outerwearId "${selectedOutfit.outerwearId}" is not a valid Outerwear item`);
  }

  if (violations.length > 0) return violations;

  if (!isSilhouetteCompatible(top.silhouette, bottom.silhouette)) {
    violations.push(
      `top silhouette "${top.silhouette}" and bottom silhouette "${bottom.silhouette}" are a contradictory ` +
        'voluminous overlap'
    );
  }

  if (outerwear) {
    const isHot = weather.ambientTempC >= HOT_TEMP_THRESHOLD_C;
    if (isHot && outerwear.warmthRating > HEAVY_OUTERWEAR_WARMTH_THRESHOLD) {
      violations.push(
        `outerwear warmthRating ${outerwear.warmthRating} exceeds the heavy-outerwear threshold for a hot day ` +
          `(ambientTempC=${weather.ambientTempC})`
      );
    }
  }

  return violations;
}

// --- Orchestrator --------------------------------------------------------------

const REQUIRED_SLOTS = ['Top', 'Bottom', 'Footwear'];

/**
 * End-to-end ReAct-style outfit recommendation: applies hard weather
 * constraints, prompts the configured AI provider (AI_PROVIDER — see
 * lib/aiProvider.js) with a Thought/Action/Observation reasoning loop, Zod-
 * validates the structured response, then re-validates the AI's actual picks
 * against the same hard constraints.
 *
 * @param {{userProfile: object, weather: {ambientTempC: number, condition?: string}, wardrobe: object[]}} params
 * @returns {Promise<{success: true, data: object} | {success: false, code: 'NO_CANDIDATES'|'SCHEMA_INVALID'|'POST_VALIDATION_FAILED', error: string, details?: unknown}>}
 */
export async function generateStyledOutfit({ userProfile, weather, wardrobe }) {
  const candidateWardrobe = applyHardConstraints(wardrobe, weather);
  const candidatesByCategory = groupByCategory(candidateWardrobe);

  const hasFullOutfit = REQUIRED_SLOTS.every((slot) => (candidatesByCategory[slot] ?? []).length > 0);
  if (!hasFullOutfit) {
    return {
      success: false,
      code: 'NO_CANDIDATES',
      error: 'Not enough weather-appropriate wardrobe items to assemble a full outfit (need a Top, Bottom, and Footwear).',
    };
  }

  const prompt = buildReActStylingPrompt({ userProfile, weather, candidatesByCategory });

  const rawResponse = await generateStructuredContent({
    prompt,
    responseSchema: RECOMMENDATION_JSON_SCHEMA,
    toolName: 'submit_outfit_recommendation_react',
    maxTokens: 2560,
  });

  const parsed = RecommendationResponseSchema.safeParse(rawResponse);
  if (!parsed.success) {
    return {
      success: false,
      code: 'SCHEMA_INVALID',
      error: 'AI provider returned a response that failed schema validation',
      details: parsed.error.flatten(),
    };
  }

  const wardrobeById = new Map(wardrobe.map((item) => [item.id, item]));
  const violations = postValidateOutfit(parsed.data.selectedOutfit, wardrobeById, weather);
  if (violations.length > 0) {
    return {
      success: false,
      code: 'POST_VALIDATION_FAILED',
      error: 'AI selection failed post-validation constraint checks',
      details: violations,
    };
  }

  return { success: true, data: parsed.data };
}
