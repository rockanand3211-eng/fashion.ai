import express from 'express';
import { generateOutfit } from '../controllers/stylistController.js';

const router = express.Router();

/**
 * @openapi
 * /api/stylist/generate-outfit:
 *   post:
 *     summary: Generate an AI-curated outfit recommendation
 *     tags: [Stylist]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [userId, weatherCondition]
 *             properties:
 *               userId:
 *                 type: string
 *                 example: 8f14e45f-ceea-4e9b-9c8f-1234567890ab
 *               weatherCondition:
 *                 type: string
 *                 enum: [HOT, MILD, COLD, RAINY, SNOW]
 *     responses:
 *       200:
 *         description: Curated outfit recommendation, or a null result if no valid combinations exist
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   type: object
 *                   nullable: true
 *                   properties:
 *                     curated_outfit_ids:
 *                       type: array
 *                       items: { type: string }
 *                     styling_advice:
 *                       type: string
 *                     suitability_score:
 *                       type: number
 *                       minimum: 0
 *                       maximum: 1
 *       400:
 *         description: Invalid request body
 *       500:
 *         description: Internal server or upstream AI provider error
 *       502:
 *         description: The AI provider returned a response that failed schema validation
 */
router.post('/generate-outfit', generateOutfit);

export default router;
