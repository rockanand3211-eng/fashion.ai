import prisma from '../lib/prisma.js';
import {
  UploadCategorizeBase64Schema,
  ClothingItemVisionExtractionSchema,
  ClothingItemExtractionSchema,
} from '../schemas/closetSchemas.js';
import { categorizeClothingImage } from '../services/closetCategorizationService.js';
import { resolveImagePayloadFromRequest } from '../services/imageStorageService.js';
import { calculateDerivedAttributes } from '../utils/clothingScorer.js';

// Used when the AI provider call itself fails outright (quota exhausted,
// provider outage, etc.) — as opposed to succeeding but returning a
// schema-invalid response, which still fails the request (a malformed AI
// response isn't safe to guess around). category must be one of
// CLOTHING_CATEGORIES; there's no 'Topwear' in that enum, so 'Top' is the
// closest valid stand-in.
const FALLBACK_VISION_EXTRACTION = {
  category: 'Top',
  sub_category: 'Shirt',
  dominant_colors: ['Unknown'],
};

/**
 * @desc    Categorize an uploaded clothing photo via the configured AI provider's vision model and save
 *          the extracted metadata as a new ClothingItem for the
 *          authenticated user.
 * @route   POST /api/v1/closet/upload-categorize
 * @access  Private (Bearer JWT)
 */
export const uploadAndCategorize = async (req, res) => {
  try {
    const payload = await resolveImagePayloadFromRequest(req, UploadCategorizeBase64Schema);
    if (payload.validationError) {
      return res.status(400).json({ success: false, error: payload.validationError.flatten() });
    }

    let extraction;
    try {
      extraction = await categorizeClothingImage(payload.base64Data, payload.mimeType);
    } catch (err) {
      console.warn('[Closet] Gemini categorization failed, falling back to default metadata:', err.message);
      extraction = FALLBACK_VISION_EXTRACTION;
    }

    const parsedVision = ClothingItemVisionExtractionSchema.safeParse(extraction);
    if (!parsedVision.success) {
      console.error('[Closet] AI provider response failed schema validation:', parsedVision.error.flatten());
      return res.status(502).json({ success: false, error: 'AI categorization returned an invalid response' });
    }

    const derived = calculateDerivedAttributes(parsedVision.data.sub_category);
    const parsedExtraction = ClothingItemExtractionSchema.safeParse({
      category: parsedVision.data.category,
      sub_category: parsedVision.data.sub_category,
      dominant_colors: parsedVision.data.dominant_colors,
      silhouette: derived.silhouette,
      formality_score: derived.formalityScore,
      warmth_rating: derived.warmthRating,
    });
    if (!parsedExtraction.success) {
      console.error('[Closet] merged extraction failed schema validation:', parsedExtraction.error.flatten());
      return res.status(502).json({ success: false, error: 'AI categorization returned an invalid response' });
    }

    const { category, sub_category, silhouette, dominant_colors, formality_score, warmth_rating } = parsedExtraction.data;

    const item = await prisma.clothingItem.create({
      data: {
        userId: req.user.id,
        imageUrl: payload.imageUrl,
        name: `${silhouette} ${dominant_colors[0]} ${sub_category}`,
        category,
        subCategory: sub_category,
        silhouette,
        dominantColors: dominant_colors,
        formalityScore: formality_score,
        warmthRating: warmth_rating,
      },
    });

    return res.status(200).json({ success: true, item });
  } catch (err) {
    console.error('[Closet] uploadAndCategorize error:', err);
    return res.status(500).json({ success: false, error: err.message });
  }
};
