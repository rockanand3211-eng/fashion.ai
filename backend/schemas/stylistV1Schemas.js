import { z } from 'zod';
import { WEATHER_WARMTH_RANGES } from '../services/retrievalService.js';

const WEATHER_CONDITIONS = Object.keys(WEATHER_WARMTH_RANGES);

export const GenerateOutfitV1RequestSchema = z.object({
  event: z.string().min(1, 'event is required').max(120),
  weather: z.enum(WEATHER_CONDITIONS),
});

export const SelectedItemsSchema = z.object({
  top_id: z.string().min(1),
  bottom_id: z.string().min(1),
  footwear_id: z.string().min(1),
});

export const StylistV1ResponseSchema = z.object({
  selected_items: SelectedItemsSchema,
  styling_reasoning: z.string().min(1),
});
