import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';

process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-jwt-secret';

vi.mock('../config/db.js', () => ({ default: vi.fn() }));
vi.mock('../lib/prisma.js', () => ({
  default: { clothingItem: { create: vi.fn() } },
}));
vi.mock('../services/closetCategorizationService.js', () => ({
  categorizeClothingImage: vi.fn(),
}));
vi.mock('../services/imageStorageService.js', () => ({
  resolveImagePayloadFromRequest: vi.fn(),
}));

const { default: prisma } = await import('../lib/prisma.js');
const { categorizeClothingImage } = await import('../services/closetCategorizationService.js');
const { resolveImagePayloadFromRequest } = await import('../services/imageStorageService.js');
const { default: app } = await import('../app.js');

const AUTH_TOKEN = jwt.sign({ sub: 'user-1' }, process.env.JWT_SECRET);

const VALID_PAYLOAD = { base64Data: 'abc123', mimeType: 'image/jpeg', imageUrl: '/uploads/abc.jpg' };

const VALID_EXTRACTION = {
  category: 'Top',
  sub_category: 'T-Shirt',
  dominant_colors: ['navy'],
};

describe('POST /api/v1/closet/upload-categorize', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    resolveImagePayloadFromRequest.mockResolvedValue(VALID_PAYLOAD);
  });

  it('rejects a request with no Authorization header', async () => {
    const res = await request(app)
      .post('/api/v1/closet/upload-categorize')
      .send({ imageBase64: 'abc123' });

    expect(res.status).toBe(401);
  });

  it('returns 400 when the image payload fails validation', async () => {
    resolveImagePayloadFromRequest.mockResolvedValue({
      validationError: { flatten: () => ({ fieldErrors: { imageBase64: ['required'] } }) },
    });

    const res = await request(app)
      .post('/api/v1/closet/upload-categorize')
      .set('Authorization', `Bearer ${AUTH_TOKEN}`)
      .send({});

    expect(res.status).toBe(400);
    expect(categorizeClothingImage).not.toHaveBeenCalled();
  });

  it('categorizes the image, synthesizes a name, and saves the new ClothingItem', async () => {
    categorizeClothingImage.mockResolvedValue(VALID_EXTRACTION);
    const createdItem = { id: 'item-1', userId: 'user-1' };
    prisma.clothingItem.create.mockResolvedValue(createdItem);

    const res = await request(app)
      .post('/api/v1/closet/upload-categorize')
      .set('Authorization', `Bearer ${AUTH_TOKEN}`)
      .send({ imageBase64: 'data:image/jpeg;base64,abc123' });

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ success: true, item: createdItem });
    expect(categorizeClothingImage).toHaveBeenCalledWith('abc123', 'image/jpeg');
    expect(prisma.clothingItem.create).toHaveBeenCalledWith({
      data: {
        userId: 'user-1',
        imageUrl: '/uploads/abc.jpg',
        name: 'Slim navy T-Shirt',
        category: 'Top',
        subCategory: 'T-Shirt',
        silhouette: 'Slim',
        dominantColors: ['navy'],
        formalityScore: 1,
        warmthRating: 1,
      },
    });
  });

  it('returns 502 when the AI provider response fails schema validation', async () => {
    categorizeClothingImage.mockResolvedValue({ category: 'NotARealCategory' });

    const res = await request(app)
      .post('/api/v1/closet/upload-categorize')
      .set('Authorization', `Bearer ${AUTH_TOKEN}`)
      .send({ imageBase64: 'abc123' });

    expect(res.status).toBe(502);
    expect(prisma.clothingItem.create).not.toHaveBeenCalled();
  });

  it('falls back to default metadata and still saves the item when Gemini fails (e.g. 429 quota exhausted)', async () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    categorizeClothingImage.mockRejectedValue(new Error('429 RESOURCE_EXHAUSTED: quota exceeded'));
    const createdItem = { id: 'item-fallback', userId: 'user-1' };
    prisma.clothingItem.create.mockResolvedValue(createdItem);

    const res = await request(app)
      .post('/api/v1/closet/upload-categorize')
      .set('Authorization', `Bearer ${AUTH_TOKEN}`)
      .send({ imageBase64: 'abc123' });

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ success: true, item: createdItem });
    expect(warnSpy).toHaveBeenCalledWith(
      expect.stringContaining('falling back to default metadata'),
      expect.stringContaining('429')
    );
    expect(prisma.clothingItem.create).toHaveBeenCalledWith({
      data: {
        userId: 'user-1',
        imageUrl: '/uploads/abc.jpg',
        name: 'Tailored Unknown Shirt',
        category: 'Top',
        subCategory: 'Shirt',
        silhouette: 'Tailored',
        dominantColors: ['Unknown'],
        formalityScore: 6,
        warmthRating: 2,
      },
    });
    warnSpy.mockRestore();
  });

  it('returns 500 when a non-AI downstream step throws (e.g. the database)', async () => {
    categorizeClothingImage.mockResolvedValue(VALID_EXTRACTION);
    prisma.clothingItem.create.mockRejectedValue(new Error('Connection to Neon lost'));

    const res = await request(app)
      .post('/api/v1/closet/upload-categorize')
      .set('Authorization', `Bearer ${AUTH_TOKEN}`)
      .send({ imageBase64: 'abc123' });

    expect(res.status).toBe(500);
    expect(res.body).toEqual({ success: false, error: 'Connection to Neon lost' });
  });
});
