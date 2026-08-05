import prisma from '../lib/prisma.js';
import { CreateClothingItemManualSchema, ListClothingItemsQuerySchema } from '../schemas/clothingSchemas.js';
import { uploadAndCategorize } from './closetController.js';

function hasImagePayload(req) {
  return Boolean(req.file) || Boolean(req.body?.imageBase64);
}

/**
 * @desc    Create a new ClothingItem — either via auto-categorization from an
 *          uploaded photo (delegates to the same handler backing
 *          POST /api/v1/closet/upload-categorize), or from directly-supplied
 *          metadata when the caller already knows the item's attributes.
 * @route   POST /api/clothing
 * @access  Private (Bearer JWT)
 */
export const createClothingItem = async (req, res) => {
  if (hasImagePayload(req)) {
    return uploadAndCategorize(req, res);
  }

  const parsedRequest = CreateClothingItemManualSchema.safeParse(req.body);
  if (!parsedRequest.success) {
    return res.status(400).json({ success: false, error: parsedRequest.error.flatten() });
  }

  try {
    const item = await prisma.clothingItem.create({
      data: { userId: req.user.id, ...parsedRequest.data },
    });
    return res.status(201).json({ success: true, item });
  } catch (err) {
    console.error('[Clothing] createClothingItem error:', err);
    return res.status(500).json({ success: false, error: err.message });
  }
};

/**
 * @desc    List the authenticated user's wardrobe, optionally filtered by
 *          category, warmth range, and laundry status. Single flat query —
 *          no relations to include, so no N+1 risk here.
 * @route   GET /api/clothing
 * @access  Private (Bearer JWT)
 */
export const listClothingItems = async (req, res) => {
  const parsedQuery = ListClothingItemsQuerySchema.safeParse(req.query);
  if (!parsedQuery.success) {
    return res.status(400).json({ success: false, error: parsedQuery.error.flatten() });
  }
  const { category, minWarmth, maxWarmth, isLaundry } = parsedQuery.data;

  const where = { userId: req.user.id };
  if (category) where.category = category;
  if (isLaundry !== undefined) where.isLaundry = isLaundry;
  if (minWarmth !== undefined || maxWarmth !== undefined) {
    where.warmthRating = {};
    if (minWarmth !== undefined) where.warmthRating.gte = minWarmth;
    if (maxWarmth !== undefined) where.warmthRating.lte = maxWarmth;
  }

  try {
    const items = await prisma.clothingItem.findMany({
      where,
      orderBy: { lastWornAt: { sort: 'asc', nulls: 'first' } },
    });
    return res.status(200).json({ success: true, items });
  } catch (err) {
    console.error('[Clothing] listClothingItems error:', err);
    return res.status(500).json({ success: false, error: err.message });
  }
};
