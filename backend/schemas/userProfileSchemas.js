import { z } from 'zod';

export const BODY_SHAPES = ['Hourglass', 'Pear', 'Inverted Triangle', 'Rectangle', 'Apple', 'Athletic'];
export const SKIN_UNDERTONES = ['Warm', 'Cool', 'Neutral'];

// Used only when the request has no multipart file — a JSON body carrying
// a base64 (optionally data-URI-prefixed) image instead.
export const ExtractPhotoBase64Schema = z.object({
  imageBase64: z.string().min(1, 'imageBase64 is required'),
  mimeType: z.string().optional(),
});

export const FitRecommendationsSchema = z.object({
  tops: z.string().min(1),
  bottoms: z.string().min(1),
});

export const VisionProfileExtractionSchema = z.object({
  bodyShape: z.enum(BODY_SHAPES),
  skinUndertone: z.enum(SKIN_UNDERTONES),
  recommendedColorPalette: z.array(z.string().min(1)).min(1),
  silhouetteNotes: z.string().min(1),
  fitRecommendations: FitRecommendationsSchema,
});
