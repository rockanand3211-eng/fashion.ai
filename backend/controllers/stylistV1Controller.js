import { GenerateOutfitV1RequestSchema, StylistV1ResponseSchema } from '../schemas/stylistV1Schemas.js';
import { getActiveClothingItems } from '../services/wardrobeService.js';
import { generateCuratedOutfit } from '../services/claudeStylistService.js';
import { buildStylistCacheKey, getCachedOutfit, setCachedOutfit } from '../services/cacheService.js';

const REQUIRED_SLOTS = ['Top', 'Bottom', 'Footwear'];

/**
 * @desc    Fetch the authenticated user's active (non-laundry) wardrobe,
 *          then ask the configured AI provider to curate and justify an outfit for the given
 *          event/weather — cached per user+event+weather for 12h.
 * @route   POST /api/v1/stylist/generate
 * @access  Private (Bearer JWT)
 */
export const generateOutfit = async (req, res) => {
  const parsedRequest = GenerateOutfitV1RequestSchema.safeParse(req.body);
  if (!parsedRequest.success) {
    return res.status(400).json({ success: false, error: parsedRequest.error.flatten() });
  }
  const { event, weather } = parsedRequest.data;
  const userId = req.user.id;

  const cacheKey = buildStylistCacheKey(userId, event, weather);

  try {
    const cached = await getCachedOutfit(cacheKey);
    if (cached) {
      return res.status(200).json({ success: true, cached: true, data: cached });
    }

    const items = await getActiveClothingItems(userId);
    const hasFullOutfit = REQUIRED_SLOTS.every((slot) => items.some((item) => item.category === slot));
    if (!hasFullOutfit) {
      return res.status(200).json({
        success: true,
        cached: false,
        data: null,
        message: 'Not enough active (non-laundry) items to assemble a full outfit.',
      });
    }

    const recommendation = await generateCuratedOutfit(items, event, weather);
    const parsedResponse = StylistV1ResponseSchema.safeParse(recommendation);
    if (!parsedResponse.success) {
      console.error('[StylistV1] AI provider response failed schema validation:', parsedResponse.error.flatten());
      return res.status(502).json({ success: false, error: 'AI stylist returned an invalid response' });
    }

    await setCachedOutfit(cacheKey, parsedResponse.data);

    return res.status(200).json({ success: true, cached: false, data: parsedResponse.data });
  } catch (err) {
    console.error('[StylistV1] generateOutfit error:', err);
    return res.status(500).json({ success: false, error: err.message });
  }
};
