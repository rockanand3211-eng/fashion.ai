import type { ClosetCardItem, ClothingItem } from '../types'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:5001'

// TEMPORARY, see .env.example: there's no login flow anywhere in this app
// yet, so every authenticated request goes out as this one hand-signed demo
// user's token until real auth exists.
const DEMO_JWT = import.meta.env.VITE_DEMO_JWT

export class ClothingUploadError extends Error {}

/**
 * Uploads a photo to POST /api/clothing, which auto-categorizes it via the
 * backend's AI Vision pipeline (Cloudinary storage + Gemini categorization +
 * Neon persistence) and returns the created ClothingItem.
 *
 * Equivalent to POST /api/v1/closet/upload-categorize — both routes are
 * backed by the same controller (closetController.uploadAndCategorize) for
 * a multipart image payload; /api/clothing is used here since it's the
 * primary REST resource endpoint for wardrobe items.
 */
export async function uploadClothingItem(file: File): Promise<ClothingItem> {
  if (!DEMO_JWT) {
    throw new ClothingUploadError(
      'VITE_DEMO_JWT is not set — see frontend/.env.example for how to sign one.'
    )
  }

  const formData = new FormData()
  // Field name must be "image" — matches multer's upload.single('image')
  // in backend/routes/clothingRoutes.js.
  formData.append('image', file, file.name)

  let response: Response
  try {
    response = await fetch(`${API_BASE_URL}/api/clothing`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${DEMO_JWT}`,
        // Deliberately no Content-Type header — the browser sets
        // multipart/form-data with the correct boundary itself when the
        // body is a FormData instance. Setting it manually breaks the
        // boundary and the backend fails to parse the upload.
      },
      body: formData,
    })
  } catch {
    throw new ClothingUploadError(
      `Could not reach the backend at ${API_BASE_URL}. Is the server running?`
    )
  }

  let payload: { success: boolean; item?: ClothingItem; error?: unknown }
  try {
    payload = await response.json()
  } catch {
    throw new ClothingUploadError(`Backend returned an unexpected response (HTTP ${response.status}).`)
  }

  if (!response.ok || !payload.success || !payload.item) {
    const message =
      typeof payload.error === 'string' ? payload.error : `Upload failed (HTTP ${response.status}).`
    throw new ClothingUploadError(message)
  }

  return payload.item
}

/** Adapts a real ClothingItem into the shape MyClosetView's grid renders —
 * see ClosetCardItem's docstring in types.ts for why this exists. */
export function mapClothingItemToClosetCard(item: ClothingItem): ClosetCardItem {
  return {
    id: item.id,
    title: item.name,
    category: item.subCategory,
    description: `${item.dominantColors.join(', ')} · ${item.silhouette} silhouette`,
    price: '—',
    img: item.imageUrl,
    utilizationScore: 0,
    daysIdle: item.lastWornAt ? new Date(item.lastWornAt).toLocaleDateString() : 'Never worn yet',
  }
}
