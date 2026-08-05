import { z } from 'zod';

export const WeatherInputSchema = z.object({
  ambientTempC: z.number(),
  condition: z.string().min(1).optional(),
});

export const SelectedOutfitSchema = z.object({
  topId: z.string().min(1),
  bottomId: z.string().min(1),
  outerwearId: z.string().min(1).nullable(),
  footwearId: z.string().min(1),
});

export const MissingPieceRecommendationSchema = z.object({
  itemType: z.string().min(1),
  reason: z.string().min(1),
});

export const RecommendationResponseSchema = z.object({
  selectedOutfit: SelectedOutfitSchema,
  stylingRationale: z.string().min(1),
  missingPieceRecommendation: MissingPieceRecommendationSchema,
});
