import express from 'express';
import { requireAuth } from '../middleware/authMiddleware.js';
import { generateOutfit } from '../controllers/outfitGenerationController.js';

const router = express.Router();

/**
 * @openapi
 * /api/outfits/generate:
 *   post:
 *     summary: Generate a styled outfit from the user's real wardrobe via the ReAct recommendation pipeline, and save it to OutfitHistory
 *     tags: [Outfits]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [ambientTempC]
 *             properties:
 *               ambientTempC:
 *                 type: number
 *                 example: 28
 *               condition:
 *                 type: string
 *                 example: sunny
 *     responses:
 *       201:
 *         description: Outfit generated and saved to OutfitHistory
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean }
 *                 data:
 *                   type: object
 *                   properties:
 *                     outfitHistory:
 *                       type: object
 *                       description: The persisted OutfitHistory row, with top/bottom/outerwear/footwear included
 *                     missingPieceRecommendation:
 *                       type: object
 *                       properties:
 *                         itemType: { type: string }
 *                         reason: { type: string }
 *       200:
 *         description: No outfit generated — the wardrobe lacks enough weather-appropriate items
 *       400:
 *         description: Invalid request body
 *       401:
 *         description: Missing, malformed, or invalid Authorization bearer token
 *       500:
 *         description: Internal server or upstream AI provider error
 *       502:
 *         description: The AI provider's response failed schema or post-validation checks
 */
router.post('/generate', requireAuth, generateOutfit);

export default router;
