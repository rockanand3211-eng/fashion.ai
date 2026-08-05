import express from 'express';
import multer from 'multer';
import { requireAuth } from '../middleware/authMiddleware.js';
import { extractPhotoProfile } from '../controllers/userProfileController.js';

// In-memory only — this is a private full-body photo, never written to
// disk or served (unlike clothing-item photos in the closet pipeline).
const upload = multer({ storage: multer.memoryStorage() });

const router = express.Router();

/**
 * @openapi
 * /api/v1/user/profile/extract-photo:
 *   post:
 *     summary: Extract a silhouette/body-shape/color profile from a full-body photo via the configured AI provider's vision model
 *     tags: [UserProfile]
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
 *         description: Extracted profile upserted for the authenticated user
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 profile:
 *                   type: object
 *                   properties:
 *                     id: { type: string }
 *                     userId: { type: string }
 *                     bodySilhouette: { type: string }
 *                     skinUndertone: { type: string }
 *                     colorPalette:
 *                       type: array
 *                       items: { type: string }
 *                     rawVisionData: { type: object }
 *       400:
 *         description: No image provided, or an invalid request body
 *       401:
 *         description: Missing, malformed, or invalid Authorization bearer token
 *       500:
 *         description: Internal server or upstream AI provider error
 *       502:
 *         description: The AI provider returned a response that failed schema validation
 */
router.post('/extract-photo', requireAuth, upload.single('image'), extractPhotoProfile);

export default router;
