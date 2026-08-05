import prisma from '../lib/prisma.js';
import { WeatherInputSchema } from '../schemas/recommendationSchemas.js';
import { getActiveClothingItems } from '../services/wardrobeService.js';
import { getUserProfile } from '../services/userProfileService.js';
import { generateStyledOutfit } from '../services/recommendationService.js';

function describeWeather(weather) {
  return weather.condition ? `${weather.condition} (${weather.ambientTempC}°C)` : `${weather.ambientTempC}°C`;
}

/**
 * @desc    Generate a styled outfit for the authenticated user via the ReAct
 *          recommendation pipeline (services/recommendationService.js) —
 *          weather-filtered against their real active wardrobe and their
 *          UserProfile if one exists — then persist it as a new
 *          OutfitHistory row.
 * @route   POST /api/outfits/generate
 * @access  Private (Bearer JWT)
 */
export const generateOutfit = async (req, res) => {
  const parsedRequest = WeatherInputSchema.safeParse(req.body);
  if (!parsedRequest.success) {
    return res.status(400).json({ success: false, error: parsedRequest.error.flatten() });
  }
  const weather = parsedRequest.data;
  const userId = req.user.id;

  try {
    const [wardrobe, userProfile] = await Promise.all([getActiveClothingItems(userId), getUserProfile(userId)]);

    const profileForPrompt = userProfile ?? { bodySilhouette: null, skinUndertone: null, stylePreferences: [] };

    const result = await generateStyledOutfit({ userProfile: profileForPrompt, weather, wardrobe });

    if (!result.success) {
      if (result.code === 'NO_CANDIDATES') {
        return res.status(200).json({ success: true, data: null, message: result.error });
      }
      return res.status(502).json({ success: false, error: result.error, details: result.details });
    }

    const { selectedOutfit, stylingRationale, missingPieceRecommendation } = result.data;

    // include the 4 related items in the same round trip — the client would
    // otherwise need 4 separate lookups (a de facto N+1) to render the outfit.
    const outfitHistory = await prisma.outfitHistory.create({
      data: {
        userId,
        topId: selectedOutfit.topId,
        bottomId: selectedOutfit.bottomId,
        outerwearId: selectedOutfit.outerwearId,
        footwearId: selectedOutfit.footwearId,
        weatherCondition: describeWeather(weather),
        stylingRationale,
      },
      include: { top: true, bottom: true, outerwear: true, footwear: true },
    });

    return res.status(201).json({ success: true, data: { outfitHistory, missingPieceRecommendation } });
  } catch (err) {
    console.error('[OutfitGeneration] generateOutfit error:', err);
    return res.status(500).json({ success: false, error: err.message });
  }
};
