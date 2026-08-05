import { v2 as cloudinary } from 'cloudinary';

let configured = false;

/** Lazily configures the Cloudinary SDK from env vars on first use (mirrors
 * the lazy-client pattern used by lib/providers/*Provider.js) so a missing
 * key fails with a clear error at call time, not at module-import time. */
function getCloudinaryClient() {
  if (!configured) {
    const { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } = process.env;
    if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET) {
      throw new Error(
        'Cloudinary is not configured (CLOUDINARY_CLOUD_NAME/CLOUDINARY_API_KEY/CLOUDINARY_API_SECRET)'
      );
    }
    cloudinary.config({
      cloud_name: CLOUDINARY_CLOUD_NAME,
      api_key: CLOUDINARY_API_KEY,
      api_secret: CLOUDINARY_API_SECRET,
      secure: true,
    });
    configured = true;
  }
  return cloudinary;
}

/**
 * Uploads a wardrobe photo to Cloudinary and returns its optimized, secure
 * (HTTPS) delivery URL.
 *
 * Note: `quality`/`fetch_format` do NOT belong at upload time, in any form —
 * confirmed empirically twice now. First (see git history) as top-level
 * `uploader.upload()` params, which silently have no effect on the returned
 * `secure_url`. Second, when nested inside the incoming `transformation`
 * array below: `quality: 'auto:eco'`/`fetch_format: 'auto'` at upload time
 * has no requesting-browser context to optimize against, and on a live test
 * actually produced a *larger* file in the wrong format (272KB PNG from a
 * 265KB JPEG source) rather than a smaller one. "auto" quality/format are
 * inherently delivery-time decisions, so they're only ever applied via the
 * `cloudinary.url()` call below. The upload-time `transformation` here is
 * intentionally resize-only (`width`/`height`/`crop`), which — unlike
 * quality/format — DOES shrink the actual stored asset (verified: a 2400x1800
 * source uploaded through this transform came back 1080x810, bytes down
 * accordingly), which is what reduces Cloudinary storage, not just delivery
 * bandwidth.
 *
 * @param {string} base64Data - raw base64 image bytes (no data URI prefix)
 * @param {string} mimeType - e.g. "image/jpeg"
 * @returns {Promise<string>} the optimized, secure delivery URL
 */
export async function uploadImageToCloudinary(base64Data, mimeType) {
  const client = getCloudinaryClient();
  const dataUri = `data:${mimeType};base64,${base64Data}`;
  const originalBytes = Buffer.byteLength(base64Data, 'base64');

  const result = await client.uploader.upload(dataUri, {
    folder: 'klosetly/wardrobe',
    transformation: [{ width: 1080, height: 1080, crop: 'limit' }],
  });

  const savingsPct = (((originalBytes - result.bytes) / originalBytes) * 100).toFixed(1);
  console.log(
    `[Cloudinary] ${(originalBytes / 1024).toFixed(1)}KB original -> ${(result.bytes / 1024).toFixed(1)}KB stored ` +
      `(${result.width}x${result.height}, ${savingsPct}% smaller)`
  );

  return client.url(result.public_id, {
    secure: true,
    quality: 'auto:eco',
    fetch_format: 'auto',
    version: result.version,
  });
}

const DATA_URI_PATTERN = /^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/;

/**
 * Pure helper (no I/O) — strips an optional data-URI prefix from a base64
 * image string, returning the raw base64 payload and its mime type.
 */
export function parseBase64Image(imageBase64, fallbackMimeType = 'image/jpeg') {
  const dataUriMatch = imageBase64.match(DATA_URI_PATTERN);
  return {
    mimeType: dataUriMatch ? dataUriMatch[1] : fallbackMimeType,
    base64Data: dataUriMatch ? dataUriMatch[2] : imageBase64,
  };
}

/**
 * Resolves the image bytes + a Cloudinary-hosted, publicly-servable URL
 * from either a multipart file upload (req.file, via multer memoryStorage)
 * or a JSON body carrying a base64 string. Shared by every controller that
 * accepts an image upload (closet auto-categorization, manual
 * clothing-item creation).
 *
 * @param {object} req - Express request
 * @param {import('zod').ZodSchema} base64BodySchema - schema for the JSON-body fallback (must have an `imageBase64` field)
 */
export async function resolveImagePayloadFromRequest(req, base64BodySchema) {
  let base64Data;
  let mimeType;

  if (req.file) {
    base64Data = req.file.buffer.toString('base64');
    mimeType = req.file.mimetype || 'image/jpeg';
  } else {
    const parsedRequest = base64BodySchema.safeParse(req.body);
    if (!parsedRequest.success) {
      return { validationError: parsedRequest.error };
    }
    ({ base64Data, mimeType } = parseBase64Image(parsedRequest.data.imageBase64, parsedRequest.data.mimeType));
  }

  const imageUrl = await uploadImageToCloudinary(base64Data, mimeType);

  return { base64Data, mimeType, imageUrl };
}
