import { CurateAndCompleteRequestSchema, CurateAndCompleteResponseSchema } from '../schemas/curateAndCompleteSchemas.js';
import { getActiveClothingItems } from '../services/wardrobeService.js';
import { getPartnerProductCandidates } from '../services/partnerCatalogService.js';
import { getUserProfile } from '../services/userProfileService.js';
import { generateCurationWithGap } from '../services/claudeStylistService.js';

const REQUIRED_SLOTS = ['Top', 'Bottom', 'Footwear'];

/**
 * @desc    Curate a Top+Bottom+Footwear outfit from the authenticated
 *          user's active (non-laundry) closet — personalized against their
 *          UserProfile (bodySilhouette/skinUndertone/fitRecommendations) when one
 *          exists — then run a gap analysis to recommend at most one B2B
 *          partner product that completes the look.
 * @route   POST /api/v1/stylist/curate-and-complete
 * @access  Private (Bearer JWT)
 */
export const curateAndComplete = async (req, res) => {
  const parsedRequest = CurateAndCompleteRequestSchema.safeParse(req.body);
  if (!parsedRequest.success) {
    return res.status(400).json({ success: false, error: parsedRequest.error.flatten() });
  }
  const { event, weather_temp } = parsedRequest.data;
  const userId = req.user.id;

  try {
    const closetItems = await getActiveClothingItems(userId);
    const hasFullOutfit = REQUIRED_SLOTS.every((slot) => closetItems.some((item) => item.category === slot));
    if (!hasFullOutfit) {
      return res.status(200).json({
        success: true,
        data: null,
        message:
          'Not enough active (non-laundry) items to assemble a full outfit — add at least one Top, Bottom, and Footwear item.',
      });
    }

    const partnerCandidates = await getPartnerProductCandidates();
    const userProfile = await getUserProfile(userId);

    const curation = await generateCurationWithGap(closetItems, partnerCandidates, event, weather_temp, userProfile);
    const parsedResponse = CurateAndCompleteResponseSchema.safeParse(curation);
    if (!parsedResponse.success) {
      console.error('[CurateAndComplete] AI provider response failed schema validation:', parsedResponse.error.flatten());
      return res.status(502).json({ success: false, error: 'AI stylist returned an invalid response' });
    }

    return res.status(200).json({ success: true, data: parsedResponse.data });
  } catch (err) {
    console.error('[CurateAndComplete] curateAndComplete error:', err);
    return res.status(500).json({ success: false, error: err.message });
  }
};
