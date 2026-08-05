import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';

process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-jwt-secret';

vi.mock('../config/db.js', () => ({ default: vi.fn() }));
vi.mock('../services/wardrobeService.js', () => ({
  getActiveClothingItems: vi.fn(),
}));
vi.mock('../services/claudeStylistService.js', () => ({
  generateOutfitRecommendation: vi.fn(),
  generateCuratedOutfit: vi.fn(),
}));
vi.mock('../services/cacheService.js', () => ({
  buildStylistCacheKey: (userId, event, weather) => `${userId}:${event}:${weather}`,
  getCachedOutfit: vi.fn(),
  setCachedOutfit: vi.fn(),
}));

const { getActiveClothingItems } = await import('../services/wardrobeService.js');
const { generateCuratedOutfit } = await import('../services/claudeStylistService.js');
const { getCachedOutfit, setCachedOutfit } = await import('../services/cacheService.js');
const { default: app } = await import('../app.js');

const AUTH_TOKEN = jwt.sign({ sub: 'user-1' }, process.env.JWT_SECRET);
const VALID_BODY = { event: 'office', weather: 'MILD' };

function itemFixture() {
  return [
    { id: 'top-1', category: 'Top', subCategory: 'T-Shirt', dominantColors: ['navy'], formalityScore: 3, warmthRating: 2 },
    { id: 'bottom-1', category: 'Bottom', subCategory: 'Chinos', dominantColors: ['khaki'], formalityScore: 3, warmthRating: 2 },
    { id: 'foot-1', category: 'Footwear', subCategory: 'Sneakers', dominantColors: ['white'], formalityScore: 3, warmthRating: 2 },
  ];
}

describe('POST /api/v1/stylist/generate', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getCachedOutfit.mockResolvedValue(null);
  });

  it('rejects a request with no Authorization header', async () => {
    const res = await request(app).post('/api/v1/stylist/generate').send(VALID_BODY);

    expect(res.status).toBe(401);
    expect(getActiveClothingItems).not.toHaveBeenCalled();
  });

  it('rejects an invalid body', async () => {
    const res = await request(app)
      .post('/api/v1/stylist/generate')
      .set('Authorization', `Bearer ${AUTH_TOKEN}`)
      .send({ event: '', weather: 'TORNADO' });

    expect(res.status).toBe(400);
  });

  it('returns a cached result without touching Prisma or Claude', async () => {
    const cached = {
      selected_items: { top_id: 'top-1', bottom_id: 'bottom-1', footwear_id: 'foot-1' },
      styling_reasoning: 'cached pick',
    };
    getCachedOutfit.mockResolvedValue(cached);

    const res = await request(app)
      .post('/api/v1/stylist/generate')
      .set('Authorization', `Bearer ${AUTH_TOKEN}`)
      .send(VALID_BODY);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ success: true, cached: true, data: cached });
    expect(getActiveClothingItems).not.toHaveBeenCalled();
    expect(generateCuratedOutfit).not.toHaveBeenCalled();
  });

  it('returns a null result when the wardrobe is missing a required slot', async () => {
    getActiveClothingItems.mockResolvedValue([
      { id: 'top-1', category: 'Top' },
      { id: 'bottom-1', category: 'Bottom' },
      // no Footwear item — e.g. it's all in the laundry
    ]);

    const res = await request(app)
      .post('/api/v1/stylist/generate')
      .set('Authorization', `Bearer ${AUTH_TOKEN}`)
      .send(VALID_BODY);

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ success: true, cached: false, data: null });
    expect(generateCuratedOutfit).not.toHaveBeenCalled();
  });

  it('calls Claude, validates, caches, and returns the curated outfit', async () => {
    getActiveClothingItems.mockResolvedValue(itemFixture());
    generateCuratedOutfit.mockResolvedValue({
      selected_items: { top_id: 'top-1', bottom_id: 'bottom-1', footwear_id: 'foot-1' },
      styling_reasoning: 'Clean casual office look suited to mild weather.',
    });

    const res = await request(app)
      .post('/api/v1/stylist/generate')
      .set('Authorization', `Bearer ${AUTH_TOKEN}`)
      .send(VALID_BODY);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      success: true,
      cached: false,
      data: {
        selected_items: { top_id: 'top-1', bottom_id: 'bottom-1', footwear_id: 'foot-1' },
        styling_reasoning: 'Clean casual office look suited to mild weather.',
      },
    });
    expect(generateCuratedOutfit).toHaveBeenCalledWith(itemFixture(), 'office', 'MILD');
    expect(setCachedOutfit).toHaveBeenCalledWith('user-1:office:MILD', res.body.data);
  });

  it('returns 502 when Claude response fails schema validation', async () => {
    getActiveClothingItems.mockResolvedValue(itemFixture());
    generateCuratedOutfit.mockResolvedValue({
      selected_items: { top_id: 'top-1' }, // missing bottom_id/footwear_id
      styling_reasoning: '',
    });

    const res = await request(app)
      .post('/api/v1/stylist/generate')
      .set('Authorization', `Bearer ${AUTH_TOKEN}`)
      .send(VALID_BODY);

    expect(res.status).toBe(502);
    expect(setCachedOutfit).not.toHaveBeenCalled();
  });

  it('returns 500 when a downstream service throws', async () => {
    getActiveClothingItems.mockRejectedValue(new Error('DB unreachable'));

    const res = await request(app)
      .post('/api/v1/stylist/generate')
      .set('Authorization', `Bearer ${AUTH_TOKEN}`)
      .send(VALID_BODY);

    expect(res.status).toBe(500);
    expect(res.body).toEqual({ success: false, error: 'DB unreachable' });
  });
});
