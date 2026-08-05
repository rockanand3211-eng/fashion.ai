import { generateStructuredContent } from '../lib/aiProvider.js';
import { BODY_SHAPES, SKIN_UNDERTONES } from '../schemas/userProfileSchemas.js';

// Required verbatim per spec — the literal instruction sent to the vision model.
export const VISION_PROFILE_PROMPT = `Analyze this full-body photo for fashion styling and silhouette profiling. Ensure privacy and focus strictly on clothing fit parameters. Return a JSON object strictly matching this schema:
{
  "bodyShape": "Hourglass" | "Pear" | "Inverted Triangle" | "Rectangle" | "Apple" | "Athletic",
  "skinUndertone": "Warm" | "Cool" | "Neutral",
  "recommendedColorPalette": ["string"],
  "silhouetteNotes": "string",
  "fitRecommendations": {
    "tops": "string",
    "bottoms": "string"
  }
}`;

const PROFILE_EXTRACTION_RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    bodyShape: { type: 'string', enum: BODY_SHAPES },
    skinUndertone: { type: 'string', enum: SKIN_UNDERTONES },
    recommendedColorPalette: {
      type: 'array',
      items: { type: 'string' },
      description: 'Colors that complement the detected skin undertone.',
    },
    silhouetteNotes: { type: 'string', description: 'Concise notes on the detected body silhouette.' },
    fitRecommendations: {
      type: 'object',
      properties: {
        tops: { type: 'string' },
        bottoms: { type: 'string' },
      },
      required: ['tops', 'bottoms'],
    },
  },
  required: ['bodyShape', 'skinUndertone', 'recommendedColorPalette', 'silhouetteNotes', 'fitRecommendations'],
};

/**
 * Sends a single full-body photo to the configured AI provider's vision
 * model (AI_PROVIDER — see lib/aiProvider.js) and asks it to extract a
 * silhouette/body-shape/color styling profile matching
 * VISION_PROFILE_PROMPT's schema.
 *
 * @param {string} base64Data - raw base64 image bytes (no data URI prefix)
 * @param {string} mimeType - e.g. "image/jpeg"
 */
export async function extractStyleProfileFromPhoto(base64Data, mimeType) {
  return generateStructuredContent({
    prompt: VISION_PROFILE_PROMPT,
    image: { base64Data, mimeType },
    responseSchema: PROFILE_EXTRACTION_RESPONSE_SCHEMA,
    toolName: 'submit_profile_extraction',
    maxTokens: 1024,
  });
}
