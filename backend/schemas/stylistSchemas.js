import { z } from 'zod';
import { WEATHER_WARMTH_RANGES } from '../services/retrievalService.js';

const WEATHER_CONDITIONS = Object.keys(WEATHER_WARMTH_RANGES);

export const GenerateOutfitRequestSchema = z.object({
  userId: z.string().min(1, 'userId is required'),
  weatherCondition: z.enum(WEATHER_CONDITIONS),
});

export const StylistResponseSchema = z.object({
  curated_outfit_ids: z.array(z.string()).min(1),
  styling_advice: z.string().min(1),
  suitability_score: z.number().min(0).max(1),
});
