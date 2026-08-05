import express from 'express';
import multer from 'multer';
import { requireAuth } from '../middleware/authMiddleware.js';
import { uploadAndCategorize } from '../controllers/closetController.js';

// In-memory only — the buffer goes straight to Cloudinary, never touching
// local disk.
const upload = multer({ storage: multer.memoryStorage() });

const router = express.Router();

/**
 * @openapi
 * /api/v1/closet/upload-categorize:
 *   post:
 *     summary: Auto-categorize a clothing photo via the configured AI provider's vision model and save it to the user's closet
 *     tags: [Closet]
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
 *             type: object
 *             required: [imageBase64]
 *             properties:
 *               imageBase64:
 *                 type: string
 *                 description: Raw base64 or data-URI-prefixed image string
 *               mimeType:
 *                 type: string
 *                 example: image/jpeg
 *     responses:
 *       200:
 *         description: Extracted metadata saved as a new ClothingItem
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 item:
 *                   type: object
 *       400:
 *         description: No image provided, or an invalid request body
 *       401:
 *         description: Missing, malformed, or invalid Authorization bearer token
 *       500:
 *         description: Internal server or upstream AI provider error
 *       502:
 *         description: The AI provider returned a response that failed schema validation
 */
router.post('/upload-categorize', requireAuth, upload.single('image'), uploadAndCategorize);

export default router;
