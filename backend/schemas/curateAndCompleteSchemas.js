import { z } from 'zod';

export const CurateAndCompleteRequestSchema = z.object({
  event: z.string().min(1, 'event is required').max(120),
  weather_temp: z.number(),
});

export const CuratedOutfitSchema = z.object({
  top: z.string().min(1),
  bottom: z.string().min(1),
  footwear: z.string().min(1),
  styling_notes: z.string().min(1),
});

export const MissingItemGapSchema = z.object({
  reason: z.string().min(1),
  // null when the closet already covers the gap, or no partner candidate fits.
  recommended_partner_product: z.string().min(1).nullable(),
});

export const CurateAndCompleteResponseSchema = z.object({
  curated_outfit: CuratedOutfitSchema,
  missing_item_gap: MissingItemGapSchema,
});
