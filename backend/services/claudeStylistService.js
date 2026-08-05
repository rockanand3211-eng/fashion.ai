import { generateStructuredContent } from '../lib/aiProvider.js';

const OUTFIT_RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    curated_outfit_ids: {
      type: 'array',
      items: { type: 'string' },
      description: 'IDs of the clothing items (from the provided candidates) chosen for the final outfit.',
    },
    styling_advice: {
      type: 'string',
      description: 'Short, concrete styling guidance for wearing this outfit.',
    },
    suitability_score: {
      type: 'number',
      description: 'How well this outfit suits the weather and formality context, from 0 (poor) to 1 (excellent).',
    },
  },
  required: ['curated_outfit_ids', 'styling_advice', 'suitability_score'],
};

const SELECT_OUTFIT_RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    selected_items: {
      type: 'object',
      properties: {
        top_id: { type: 'string', description: 'id of the chosen TOP clothing item' },
        bottom_id: { type: 'string', description: 'id of the chosen BOTTOM clothing item' },
        footwear_id: { type: 'string', description: 'id of the chosen FOOTWEAR clothing item' },
      },
      required: ['top_id', 'bottom_id', 'footwear_id'],
    },
    styling_reasoning: {
      type: 'string',
      description: 'Concise explanation of why this combination suits the target event and weather.',
    },
  },
  required: ['selected_items', 'styling_reasoning'],
};

function buildPrompt(candidates, weatherCondition) {
  return [
    `You are an expert fashion stylist. Weather condition: ${weatherCondition}.`,
    'Choose the single best 3-piece outfit from the candidates below, already ranked by formality-fit and staleness (how long unworn).',
    'Candidates (JSON):',
    JSON.stringify(candidates, null, 2),
    'Return the clothing item ids of your chosen combination as curated_outfit_ids, concise styling_advice, and a suitability_score between 0 and 1.',
  ].join('\n');
}

/**
 * Sends retrieval candidates to the configured AI provider (AI_PROVIDER —
 * see lib/aiProvider.js) and asks it to pick and justify the best outfit,
 * forcing a structured JSON response.
 *
 * @param {Array} candidates - output of retrievalService.getRetrievalCandidates
 * @param {string} weatherCondition
 * @returns {Promise<{curated_outfit_ids: string[], styling_advice: string, suitability_score: number}>}
 */
export async function generateOutfitRecommendation(candidates, weatherCondition) {
  return generateStructuredContent({
    prompt: buildPrompt(candidates, weatherCondition),
    responseSchema: OUTFIT_RESPONSE_SCHEMA,
    toolName: 'submit_outfit_recommendation',
    maxTokens: 2048,
  });
}

function buildCuratedOutfitPrompt(items, event, weather) {
  const summarizedItems = items.map((item) => ({
    id: item.id,
    category: item.category,
    subCategory: item.subCategory,
    dominantColors: item.dominantColors,
    formalityScore: item.formalityScore,
    warmthRating: item.warmthRating,
  }));

  return [
    "You are an expert fashion stylist helping a user get dressed from their own wardrobe.",
    `Target event: ${event}.`,
    `Local weather condition: ${weather}.`,
    'Available wardrobe items (already excludes anything in the laundry), as JSON:',
    JSON.stringify(summarizedItems, null, 2),
    'Pick exactly one Top, one Bottom, and one Footwear item id from this list that best fits ' +
      'the event and weather, and explain your reasoning concisely in styling_reasoning.',
  ].join('\n');
}

/**
 * Sends a user's full active wardrobe (plus event/weather context) to the
 * configured AI provider (AI_PROVIDER — see lib/aiProvider.js) and asks it
 * to select one Top + Bottom + Footwear item and justify the pick, forcing
 * a structured JSON response.
 *
 * @param {Array} items - active (non-laundry) ClothingItem rows
 * @param {string} event - target occasion, e.g. "office", "wedding"
 * @param {string} weather
 * @returns {Promise<{selected_items: {top_id: string, bottom_id: string, footwear_id: string}, styling_reasoning: string}>}
 */
export async function generateCuratedOutfit(items, event, weather) {
  return generateStructuredContent({
    prompt: buildCuratedOutfitPrompt(items, event, weather),
    responseSchema: SELECT_OUTFIT_RESPONSE_SCHEMA,
    toolName: 'submit_curated_outfit',
    maxTokens: 2048,
  });
}

const CURATE_AND_COMPLETE_RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    curated_outfit: {
      type: 'object',
      properties: {
        top: { type: 'string', description: 'id of the chosen Top closet item' },
        bottom: { type: 'string', description: 'id of the chosen Bottom closet item' },
        footwear: { type: 'string', description: 'id of the chosen Footwear closet item' },
        styling_notes: { type: 'string', description: 'Concise styling guidance for this outfit.' },
      },
      required: ['top', 'bottom', 'footwear', 'styling_notes'],
    },
    missing_item_gap: {
      type: 'object',
      properties: {
        reason: {
          type: 'string',
          description: 'Why a layer/accent/accessory is (or is not) missing from the closet for this look.',
        },
        recommended_partner_product: {
          type: 'string',
          nullable: true,
          description:
            'id of the partner catalog product that best fills the gap, or null if the closet already ' +
            'covers it or no suitable candidate exists.',
        },
      },
      required: ['reason', 'recommended_partner_product'],
    },
  },
  required: ['curated_outfit', 'missing_item_gap'],
};

function buildCurateAndCompletePrompt(closetItems, partnerCandidates, event, weatherTemp, userProfile) {
  const summarizedCloset = closetItems.map((item) => ({
    id: item.id,
    category: item.category,
    subCategory: item.subCategory,
    dominantColors: item.dominantColors,
    formalityScore: item.formalityScore,
    warmthRating: item.warmthRating,
    usageCount: item.usageCount,
    lastWornAt: item.lastWornAt,
  }));

  const summarizedPartnerCatalog = partnerCandidates.map((product) => ({
    id: product.id,
    name: product.name,
    category: product.category,
    subCategory: product.subCategory,
    color: product.color,
    formalityScore: product.formalityScore,
    warmthRating: product.warmthRating,
    price: product.price,
  }));

  const profileSection = userProfile
    ? [
        "User's body-shape and color profile (from a prior photo analysis) — the outfit and any gap-fill " +
          'recommendation must complement this, not just the event/weather:',
        JSON.stringify(
          {
            bodySilhouette: userProfile.bodySilhouette,
            skinUndertone: userProfile.skinUndertone,
            fitRecommendations: userProfile.rawVisionData?.fitRecommendations ?? null,
          },
          null,
          2
        ),
      ].join('\n')
    : 'No body-shape/color profile is on file for this user yet — style based on the closet, event, and weather alone.';

  return [
    'You are an expert fashion stylist and personal shopper.',
    `Target event: ${event}.`,
    `Local weather temperature: ${weatherTemp}.`,
    '',
    profileSection,
    '',
    "User's active closet items (already excludes anything in the laundry), as JSON:",
    JSON.stringify(summarizedCloset, null, 2),
    '',
    'B2B partner catalog candidates (layering/accent/accessory items only), as JSON:',
    JSON.stringify(summarizedPartnerCatalog, null, 2),
    '',
    'Task:',
    '1. Pick exactly one Top, one Bottom, and one Footwear item id FROM THE CLOSET LIST ONLY that best fits ' +
      'the event and weather. When multiple items are similarly suitable, prefer ones with a lower usageCount or a ' +
      "lastWornAt that is null/further in the past. If a body-shape/color profile is provided above, the choice " +
      "must also suit the user's body shape and follow their fit recommendations.",
    '2. Perform a gap analysis: using the full closet list (including any Outerwear/Accessory items already ' +
      'owned), decide whether a key layer, accent, or accessory is missing to elevate this outfit for the ' +
      "event/weather and (if provided) the user's silhouette.",
    '3. If something is missing and the partner catalog has a suitable candidate, pick exactly one product id ' +
      'FROM THE PARTNER CATALOG LIST ONLY as recommended_partner_product and explain why in reason. If nothing is ' +
      'missing, or no suitable partner candidate exists, set recommended_partner_product to null and explain that in reason.',
  ].join('\n');
}

/**
 * Sends a user's active closet plus B2B partner catalog candidates to the
 * configured AI provider (AI_PROVIDER — see lib/aiProvider.js) and asks it
 * to curate a Top+Bottom+Footwear outfit from the closet, then perform a
 * gap analysis recommending at most one partner product to complete the
 * look, forcing a structured JSON response.
 *
 * @param {Array} closetItems - active (non-laundry) ClothingItem rows
 * @param {Array} partnerCandidates - PartnerProduct rows (Outerwear/Accessory)
 * @param {string} event
 * @param {number} weatherTemp
 * @param {{bodySilhouette: string, skinUndertone: string, rawVisionData: object}|null} [userProfile] - from UserProfile, or null if the user hasn't completed photo extraction yet
 * @returns {Promise<{curated_outfit: {top: string, bottom: string, footwear: string, styling_notes: string}, missing_item_gap: {reason: string, recommended_partner_product: string|null}}>}
 */
export async function generateCurationWithGap(closetItems, partnerCandidates, event, weatherTemp, userProfile = null) {
  return generateStructuredContent({
    prompt: buildCurateAndCompletePrompt(closetItems, partnerCandidates, event, weatherTemp, userProfile),
    responseSchema: CURATE_AND_COMPLETE_RESPONSE_SCHEMA,
    toolName: 'submit_curated_outfit_with_gap',
    maxTokens: 2560,
  });
}
