import { z } from 'zod';

// Independent, richer schema for the synthetic ML-stress-test dataset used
// by the ReAct recommendation pipeline (services/recommendationService.js).
// Deliberately NOT the same shape as the production Prisma ClothingItem
// model (e.g. warmthRating here is 1-10, not the live DB's 1-5) — this is a
// separate fixture set for exercising/prototyping the recommendation logic,
// not a mirror of what's persisted today.

export const WARDROBE_CATEGORIES = ['Top', 'Bottom', 'Outerwear', 'Footwear'];
export const SILHOUETTES = ['Oversized', 'Slim', 'Boxy', 'Tailored', 'A-Line'];

export const WardrobeItemSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  category: z.enum(WARDROBE_CATEGORIES),
  subCategory: z.string().min(1),
  dominantColors: z.array(z.string().min(1)).min(1),
  formalityScore: z.number().int().min(1).max(10),
  warmthRating: z.number().int().min(1).max(10),
  silhouette: z.enum(SILHOUETTES),
  texture: z.string().min(1),
  // ISO timestamps of past wear events, newest last.
  usageHistory: z.array(z.string().datetime()),
});

export const BODY_SILHOUETTES = ['Hourglass', 'Pear', 'Rectangle', 'Inverted Triangle', 'Athletic'];
export const SKIN_UNDERTONES = ['Warm', 'Cool', 'Neutral'];

export const ClimateLocationSchema = z.object({
  city: z.string().min(1),
  country: z.string().min(1),
  avgTempC: z.number(),
});

export const MockUserProfileSchema = z.object({
  id: z.string().min(1),
  bodySilhouette: z.enum(BODY_SILHOUETTES),
  skinUndertone: z.enum(SKIN_UNDERTONES),
  climateLocation: ClimateLocationSchema,
  stylePreferences: z.array(z.string().min(1)).min(1),
});
