import prisma from '../lib/prisma.js';
import { ExtractPhotoBase64Schema, VisionProfileExtractionSchema } from '../schemas/userProfileSchemas.js';
import { extractStyleProfileFromPhoto } from '../services/profileVisionService.js';
import { parseBase64Image } from '../services/imageStorageService.js';

/**
 * Resolves the image bytes for the AI provider's vision model from either a multipart file
 * upload (req.file, via multer memoryStorage) or a JSON body carrying a
 * base64 string. Unlike the closet-item pipeline, this photo is never
 * written to disk or served — it's a private full-body photo, used only
 * transiently for the Vision call.
 */
function resolvePhotoPayload(req) {
  if (req.file) {
    return {
      base64Data: req.file.buffer.toString('base64'),
      mimeType: req.file.mimetype || 'image/jpeg',
    };
  }

  const parsedRequest = ExtractPhotoBase64Schema.safeParse(req.body);
  if (!parsedRequest.success) {
    return { validationError: parsedRequest.error };
  }

  return parseBase64Image(parsedRequest.data.imageBase64, parsedRequest.data.mimeType);
}

/**
 * @desc    Extract a silhouette/body-shape/color styling profile from a
 *          single full-body photo via the configured AI provider's vision model, and upsert it into the
 *          authenticated user's UserProfile row.
 * @route   POST /api/v1/user/profile/extract-photo
 * @access  Private (Bearer JWT)
 */
export const extractPhotoProfile = async (req, res) => {
  const payload = resolvePhotoPayload(req);
  if (payload.validationError) {
    return res.status(400).json({ success: false, error: payload.validationError.flatten() });
  }

  try {
    const extraction = await extractStyleProfileFromPhoto(payload.base64Data, payload.mimeType);
    const parsedExtraction = VisionProfileExtractionSchema.safeParse(extraction);
    if (!parsedExtraction.success) {
      console.error('[UserProfile] AI provider response failed schema validation:', parsedExtraction.error.flatten());
      return res.status(502).json({ success: false, error: 'AI profile extraction returned an invalid response' });
    }

    // The Vision extraction contract's JSON key is "bodyShape" (verbatim per
    // the required prompt schema); the Prisma column is bodySilhouette, to
    // match the naming used elsewhere (seed data, recommendationService).
    const { bodyShape: bodySilhouette, skinUndertone, recommendedColorPalette } = parsedExtraction.data;

    const profile = await prisma.userProfile.upsert({
      where: { userId: req.user.id },
      update: {
        bodySilhouette,
        skinUndertone,
        colorPalette: recommendedColorPalette,
        rawVisionData: parsedExtraction.data,
      },
      create: {
        userId: req.user.id,
        bodySilhouette,
        skinUndertone,
        colorPalette: recommendedColorPalette,
        rawVisionData: parsedExtraction.data,
      },
    });

    return res.status(200).json({ success: true, profile });
  } catch (err) {
    console.error('[UserProfile] extractPhotoProfile error:', err);
    return res.status(500).json({ success: false, error: err.message });
  }
};
