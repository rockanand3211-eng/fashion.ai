import { GenerateOutfitRequestSchema, StylistResponseSchema } from '../schemas/stylistSchemas.js';
import { getRetrievalCandidates } from '../services/retrievalService.js';
import { generateOutfitRecommendation } from '../services/claudeStylistService.js';

/**
 * @desc    Retrieve deterministic outfit candidates, then ask the configured AI provider to
 *          curate and justify the single best pick.
 * @route   POST /api/stylist/generate-outfit
 * @access  Public
 */
export const generateOutfit = async (req, res) => {
  const parsedRequest = GenerateOutfitRequestSchema.safeParse(req.body);
  if (!parsedRequest.success) {
    return res.status(400).json({ success: false, error: parsedRequest.error.flatten() });
  }
  const { userId, weatherCondition } = parsedRequest.data;

  try {
    const candidates = await getRetrievalCandidates(userId, weatherCondition);
    if (candidates.length === 0) {
      return res.status(200).json({
        success: true,
        data: null,
        message: 'No valid outfit combinations found for this weather condition.',
      });
    }

    const recommendation = await generateOutfitRecommendation(candidates, weatherCondition);
    const parsedResponse = StylistResponseSchema.safeParse(recommendation);
    if (!parsedResponse.success) {
      console.error('[Stylist] AI provider response failed schema validation:', parsedResponse.error.flatten());
      return res.status(502).json({ success: false, error: 'AI stylist returned an invalid response' });
    }

    return res.status(200).json({ success: true, data: parsedResponse.data });
  } catch (err) {
    console.error('[Stylist] generateOutfit error:', err);
    return res.status(500).json({ success: false, error: err.message });
  }
};
