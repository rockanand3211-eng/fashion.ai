import { z } from 'zod';
import { CLOTHING_CATEGORIES } from './closetSchemas.js';
import { SILHOUETTES } from './seedDataSchemas.js';

// Manual-metadata create path — used when the caller already knows the
// item's attributes and isn't uploading a photo for auto-categorization.
export const CreateClothingItemManualSchema = z.object({
  name: z.string().min(1),
  category: z.enum(CLOTHING_CATEGORIES),
  subCategory: z.string().min(1),
  silhouette: z.enum(SILHOUETTES),
  dominantColors: z.array(z.string().min(1)).min(1),
  formalityScore: z.number().int().min(1).max(10),
  warmthRating: z.number().int().min(1).max(5),
  imageUrl: z.string().min(1),
});

const optionalBoolFromString = z
  .enum(['true', 'false'])
  .optional()
  .transform((value) => (value === undefined ? undefined : value === 'true'));

export const ListClothingItemsQuerySchema = z.object({
  category: z.enum(CLOTHING_CATEGORIES).optional(),
  minWarmth: z.coerce.number().int().min(1).max(5).optional(),
  maxWarmth: z.coerce.number().int().min(1).max(5).optional(),
  isLaundry: optionalBoolFromString,
});
