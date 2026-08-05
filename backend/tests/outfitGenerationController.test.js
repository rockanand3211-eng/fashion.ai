import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';

process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-jwt-secret';

vi.mock('../config/db.js', () => ({ default: vi.fn() }));
vi.mock('../lib/prisma.js', () => ({
  default: { outfitHistory: { create: vi.fn() } },
}));
vi.mock('../services/wardrobeService.js', () => ({
  getActiveClothingItems: vi.fn(),
}));
vi.mock('../services/userProfileService.js', () => ({
  getUserProfile: vi.fn(),
}));
vi.mock('../services/recommendationService.js', () => ({
  generateStyledOutfit: vi.fn(),
}));

const { default: prisma } = await import('../lib/prisma.js');
const { getActiveClothingItems } = await import('../services/wardrobeService.js');
const { getUserProfile } = await import('../services/userProfileService.js');
const { generateStyledOutfit } = await import('../services/recommendationService.js');
const { default: app } = await import('../app.js');

const AUTH_TOKEN = jwt.sign({ sub: 'user-1' }, process.env.JWT_SECRET);
const VALID_BODY = { ambientTempC: 28, condition: 'sunny' };

describe('POST /api/outfits/generate', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getActiveClothingItems.mockResolvedValue([{ id: 'top-1' }, { id: 'bottom-1' }, { id: 'foot-1' }]);
  });

  it('rejects a request with no Authorization header', async () => {
    const res = await request(app).post('/api/outfits/generate').send(VALID_BODY);

    expect(res.status).toBe(401);
    expect(getActiveClothingItems).not.toHaveBeenCalled();
  });

  it('rejects an invalid body', async () => {
    const res = await request(app)
      .post('/api/outfits/generate')
      .set('Authorization', `Bearer ${AUTH_TOKEN}`)
      .send({ ambientTempC: 'hot' });

    expect(res.status).toBe(400);
  });

  it('falls back gracefully when no UserProfile exists yet', async () => {
    getUserProfile.mockResolvedValue(null);
    generateStyledOutfit.mockResolvedValue({
      success: true,
      data: {
        selectedOutfit: { topId: 'top-1', bottomId: 'bottom-1', outerwearId: null, footwearId: 'foot-1' },
        stylingRationale: 'x',
        missingPieceRecommendation: { itemType: 'belt', reason: 'x' },
      },
    });
    prisma.outfitHistory.create.mockResolvedValue({ id: 'oh-1' });

    const res = await request(app)
      .post('/api/outfits/generate')
      .set('Authorization', `Bearer ${AUTH_TOKEN}`)
      .send(VALID_BODY);

    expect(res.status).toBe(201);
    expect(generateStyledOutfit).toHaveBeenCalledWith({
      userProfile: { bodySilhouette: null, skinUndertone: null, stylePreferences: [] },
      weather: VALID_BODY,
      wardrobe: [{ id: 'top-1' }, { id: 'bottom-1' }, { id: 'foot-1' }],
    });
  });

  it('returns a clean 200 fallback when there are not enough weather-appropriate items', async () => {
    getUserProfile.mockResolvedValue(null);
    generateStyledOutfit.mockResolvedValue({
      success: false,
      code: 'NO_CANDIDATES',
      error: 'Not enough weather-appropriate wardrobe items to assemble a full outfit.',
    });

    const res = await request(app)
      .post('/api/outfits/generate')
      .set('Authorization', `Bearer ${AUTH_TOKEN}`)
      .send(VALID_BODY);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      success: true,
      data: null,
      message: 'Not enough weather-appropriate wardrobe items to assemble a full outfit.',
    });
    expect(prisma.outfitHistory.create).not.toHaveBeenCalled();
  });

  it.each(['SCHEMA_INVALID', 'POST_VALIDATION_FAILED'])('returns 502 when the pipeline fails with code %s', async (code) => {
    getUserProfile.mockResolvedValue(null);
    generateStyledOutfit.mockResolvedValue({ success: false, code, error: 'bad response', details: ['x'] });

    const res = await request(app)
      .post('/api/outfits/generate')
      .set('Authorization', `Bearer ${AUTH_TOKEN}`)
      .send(VALID_BODY);

    expect(res.status).toBe(502);
    expect(res.body).toEqual({ success: false, error: 'bad response', details: ['x'] });
    expect(prisma.outfitHistory.create).not.toHaveBeenCalled();
  });

  it('persists the outfit to OutfitHistory with related items included, and returns 201', async () => {
    const profile = { bodySilhouette: 'Hourglass', skinUndertone: 'Warm', stylePreferences: ['minimalist'] };
    getUserProfile.mockResolvedValue(profile);
    generateStyledOutfit.mockResolvedValue({
      success: true,
      data: {
        selectedOutfit: { topId: 'top-1', bottomId: 'bottom-1', outerwearId: 'coat-1', footwearId: 'foot-1' },
        stylingRationale: 'A breathable look for a sunny day.',
        missingPieceRecommendation: { itemType: 'sunglasses', reason: 'Polish and UV protection.' },
      },
    });
    const persistedRow = { id: 'oh-1', top: {}, bottom: {}, outerwear: {}, footwear: {} };
    prisma.outfitHistory.create.mockResolvedValue(persistedRow);

    const res = await request(app)
      .post('/api/outfits/generate')
      .set('Authorization', `Bearer ${AUTH_TOKEN}`)
      .send(VALID_BODY);

    expect(res.status).toBe(201);
    expect(res.body).toEqual({
      success: true,
      data: {
        outfitHistory: persistedRow,
        missingPieceRecommendation: { itemType: 'sunglasses', reason: 'Polish and UV protection.' },
      },
    });
    expect(getUserProfile).toHaveBeenCalledWith('user-1');
    expect(generateStyledOutfit).toHaveBeenCalledWith({
      userProfile: profile,
      weather: VALID_BODY,
      wardrobe: expect.any(Array),
    });
    expect(prisma.outfitHistory.create).toHaveBeenCalledWith({
      data: {
        userId: 'user-1',
        topId: 'top-1',
        bottomId: 'bottom-1',
        outerwearId: 'coat-1',
        footwearId: 'foot-1',
        weatherCondition: 'sunny (28°C)',
        stylingRationale: 'A breathable look for a sunny day.',
      },
      include: { top: true, bottom: true, outerwear: true, footwear: true },
    });
  });

  it('returns 500 when a downstream service throws', async () => {
    getActiveClothingItems.mockRejectedValue(new Error('DB unreachable'));

    const res = await request(app)
      .post('/api/outfits/generate')
      .set('Authorization', `Bearer ${AUTH_TOKEN}`)
      .send(VALID_BODY);

    expect(res.status).toBe(500);
    expect(res.body).toEqual({ success: false, error: 'DB unreachable' });
  });
});
