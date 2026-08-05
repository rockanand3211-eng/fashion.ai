import express from 'express';
import multer from 'multer';
import { requireAuth } from '../middleware/authMiddleware.js';
import { createClothingItem, listClothingItems } from '../controllers/clothingController.js';

// In-memory only — the buffer goes straight to Cloudinary, never touching
// local disk.
const upload = multer({ storage: multer.memoryStorage() });

const router = express.Router();

/**
 * @openapi
 * /api/clothing:
 *   post:
 *     summary: Create a ClothingItem — auto-categorized from a photo, or from directly-supplied metadata
 *     tags: [Clothing]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               image:
 *                 type: string
 *                 format: binary
 *         application/json:
 *           schema:
 *             oneOf:
 *               - type: object
 *                 required: [imageBase64]
 *                 properties:
 *                   imageBase64: { type: string }
 *                   mimeType: { type: string, example: image/jpeg }
 *               - type: object
 *                 required: [name, category, subCategory, silhouette, dominantColors, formalityScore, warmthRating, imageUrl]
 *                 properties:
 *                   name: { type: string }
 *                   category: { type: string, enum: [Top, Bottom, Footwear, Outerwear, Accessory] }
 *                   subCategory: { type: string }
 *                   silhouette: { type: string, enum: [Oversized, Slim, Boxy, Tailored, A-Line] }
 *                   dominantColors: { type: array, items: { type: string } }
 *                   formalityScore: { type: integer, minimum: 1, maximum: 10 }
 *                   warmthRating: { type: integer, minimum: 1, maximum: 5 }
 *                   imageUrl: { type: string }
 *     responses:
 *       200:
 *         description: Item created via auto-categorization
 *       201:
 *         description: Item created from directly-supplied metadata
 *       400:
 *         description: No image and no valid metadata provided
 *       401:
 *         description: Missing, malformed, or invalid Authorization bearer token
 *       500:
 *         description: Internal server or upstream AI provider error
 *       502:
 *         description: The AI provider returned a response that failed schema validation
 */
router.post('/', requireAuth, upload.single('image'), createClothingItem);

/**
 * @openapi
 * /api/clothing:
 *   get:
 *     summary: List the authenticated user's wardrobe, filterable by category/warmth/laundry status
 *     tags: [Clothing]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: category
 *         schema: { type: string, enum: [Top, Bottom, Footwear, Outerwear, Accessory] }
 *       - in: query
 *         name: minWarmth
 *         schema: { type: integer, minimum: 1, maximum: 5 }
 *       - in: query
 *         name: maxWarmth
 *         schema: { type: integer, minimum: 1, maximum: 5 }
 *       - in: query
 *         name: isLaundry
 *         schema: { type: string, enum: [true, false] }
 *     responses:
 *       200:
 *         description: The filtered wardrobe list
 *       400:
 *         description: Invalid query parameters
 *       401:
 *         description: Missing, malformed, or invalid Authorization bearer token
 */
router.get('/', requireAuth, listClothingItems);

export default router;
