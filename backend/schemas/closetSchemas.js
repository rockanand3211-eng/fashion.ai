import { z } from 'zod';
import { SILHOUETTES } from './seedDataSchemas.js';

export const CLOTHING_CATEGORIES = ['Top', 'Bottom', 'Footwear', 'Outerwear', 'Accessory'];

// Used only when the request has no multipart file — a JSON body carrying
// a base64 (optionally data-URI-prefixed) image instead.
export const UploadCategorizeBase64Schema = z.object({
  imageBase64: z.string().min(1, 'imageBase64 is required'),
  mimeType: z.string().optional(),
});

// What the AI vision model itself is asked for now — see
// utils/clothingScorer.js for how silhouette/formality/warmth get filled in
// from sub_category afterward.
export const ClothingItemVisionExtractionSchema = z.object({
  category: z.enum(CLOTHING_CATEGORIES),
  sub_category: z.string().min(1),
  dominant_colors: z.array(z.string().min(1)).min(1),
});

// The full shape after merging the vision extraction with clothingScorer's
// derived attributes — validated once more before it hits the DB.
export const ClothingItemExtractionSchema = z.object({
  category: z.enum(CLOTHING_CATEGORIES),
  sub_category: z.string().min(1),
  silhouette: z.enum(SILHOUETTES),
  dominant_colors: z.array(z.string().min(1)).min(1),
  formality_score: z.number().int().min(1).max(10),
  warmth_rating: z.number().int().min(1).max(5),
});
