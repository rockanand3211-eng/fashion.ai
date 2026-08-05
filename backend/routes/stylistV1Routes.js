import express from 'express';
import { requireAuth } from '../middleware/authMiddleware.js';
import { generateOutfit } from '../controllers/stylistV1Controller.js';
import { curateAndComplete } from '../controllers/curateAndCompleteController.js';

const router = express.Router();

/**
 * @openapi
 * /api/v1/stylist/generate:
 *   post:
 *     summary: Generate an AI-curated outfit from the authenticated user's active wardrobe
 *     tags: [StylistV1]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [event, weather]
 *             properties:
 *               event:
 *                 type: string
 *                 example: office
 *               weather:
 *                 type: string
 *                 enum: [HOT, MILD, COLD, RAINY, SNOW]
 *     responses:
 *       200:
 *         description: Curated outfit (possibly served from cache), or a null result if the wardrobe lacks a full outfit
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 cached:
 *                   type: boolean
 *                 data:
 *                   type: object
 *                   nullable: true
 *                   properties:
 *                     selected_items:
 *                       type: object
 *                       properties:
 *                         top_id: { type: string }
 *                         bottom_id: { type: string }
 *                         footwear_id: { type: string }
 *                     styling_reasoning:
 *                       type: string
 *       400:
 *         description: Invalid request body
 *       401:
 *         description: Missing, malformed, or invalid Authorization bearer token
 *       500:
 *         description: Internal server or upstream AI provider error
 *       502:
 *         description: The AI provider returned a response that failed schema validation
 */
router.post('/generate', requireAuth, generateOutfit);

/**
 * @openapi
 * /api/v1/stylist/curate-and-complete:
 *   post:
 *     summary: Curate a Top+Bottom+Footwear outfit from the user's closet and recommend a partner product to fill any gap
 *     tags: [StylistV1]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [event, weather_temp]
 *             properties:
 *               event:
 *                 type: string
 *                 example: wedding
 *               weather_temp:
 *                 type: number
 *                 example: 18
 *     responses:
 *       200:
 *         description: Curated outfit and gap-fill recommendation, or a null result if the closet lacks a full outfit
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
 *                     curated_outfit:
 *                       type: object
 *                       properties:
 *                         top: { type: string }
 *                         bottom: { type: string }
 *                         footwear: { type: string }
 *                         styling_notes: { type: string }
 *                     missing_item_gap:
 *                       type: object
 *                       properties:
 *                         reason: { type: string }
 *                         recommended_partner_product: { type: string, nullable: true }
 *       400:
 *         description: Invalid request body
 *       401:
 *         description: Missing, malformed, or invalid Authorization bearer token
 *       500:
 *         description: Internal server or upstream AI provider error
 *       502:
 *         description: The AI provider returned a response that failed schema validation
 */
router.post('/curate-and-complete', requireAuth, curateAndComplete);

export default router;
