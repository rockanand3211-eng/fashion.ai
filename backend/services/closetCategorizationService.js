import { generateStructuredContent } from '../lib/aiProvider.js';
import { CLOTHING_CATEGORIES } from '../schemas/closetSchemas.js';

// Deliberately narrow: silhouette/formality/warmth used to be AI-guessed
// here too, but they're now derived deterministically from sub_category by
// utils/clothingScorer.js — asking the vision model for only what it can
// actually see in the photo cuts prompt/response size and lets it spend its
// whole token budget on getting these three right.
const CATEGORIZE_RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    category: { type: 'string', enum: CLOTHING_CATEGORIES },
    sub_category: {
      type: 'string',
      description: "Specific garment type, e.g. 'T-Shirt', 'Jeans', 'Sneakers'.",
    },
    dominant_colors: {
      type: 'array',
      items: { type: 'string' },
      description: 'Dominant color(s) of the item.',
    },
  },
  required: ['category', 'sub_category', 'dominant_colors'],
};

const CATEGORIZE_PROMPT =
  'This is a photo of a single clothing item. Extract only its category, sub_category, and dominant_colors.';

/**
 * Sends a single clothing-item photo to the configured AI provider's vision
 * model (AI_PROVIDER — see lib/aiProvider.js) and asks it to extract
 * lightweight structured metadata (category/sub_category/dominant_colors
 * only — see utils/clothingScorer.js for the rest).
 *
 * @param {string} base64Data - raw base64 image bytes (no data URI prefix)
 * @param {string} mimeType - e.g. "image/jpeg"
 * @returns {Promise<{category: string, sub_category: string, dominant_colors: string[]}>}
 */
export async function categorizeClothingImage(base64Data, mimeType) {
  return generateStructuredContent({
    prompt: CATEGORIZE_PROMPT,
    image: { base64Data, mimeType },
    responseSchema: CATEGORIZE_RESPONSE_SCHEMA,
    toolName: 'submit_clothing_item_metadata',
    maxTokens: 512,
  });
}
