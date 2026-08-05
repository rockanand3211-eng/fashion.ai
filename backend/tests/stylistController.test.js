import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';

vi.mock('../config/db.js', () => ({ default: vi.fn() }));
vi.mock('../services/retrievalService.js', () => ({
  getRetrievalCandidates: vi.fn(),
  WEATHER_WARMTH_RANGES: { HOT: [1, 2], MILD: [2, 3], COLD: [3, 5], RAINY: [2, 4], SNOW: [4, 5] },
}));
vi.mock('../services/claudeStylistService.js', () => ({
  generateOutfitRecommendation: vi.fn(),
}));

const { getRetrievalCandidates } = await import('../services/retrievalService.js');
const { generateOutfitRecommendation } = await import('../services/claudeStylistService.js');
const { default: app } = await import('../app.js');

const VALID_BODY = { userId: 'user-1', weatherCondition: 'MILD' };

describe('POST /api/stylist/generate-outfit', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('rejects a request missing required fields', async () => {
    const res = await request(app).post('/api/stylist/generate-outfit').send({});

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(getRetrievalCandidates).not.toHaveBeenCalled();
  });

  it('rejects an unrecognized weatherCondition', async () => {
    const res = await request(app)
      .post('/api/stylist/generate-outfit')
      .send({ userId: 'user-1', weatherCondition: 'TORNADO' });

    expect(res.status).toBe(400);
  });

  it('returns a null result with no Claude call when there are no candidates', async () => {
    getRetrievalCandidates.mockResolvedValue([]);

    const res = await request(app).post('/api/stylist/generate-outfit').send(VALID_BODY);

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ success: true, data: null });
    expect(generateOutfitRecommendation).not.toHaveBeenCalled();
  });

  it('returns Claude\'s curated outfit when candidates and response are valid', async () => {
    getRetrievalCandidates.mockResolvedValue([{ combinationId: 'combo-0', items: [] }]);
    generateOutfitRecommendation.mockResolvedValue({
      curated_outfit_ids: ['item-1', 'item-2', 'item-3'],
      styling_advice: 'Roll the sleeves and keep it simple.',
      suitability_score: 0.9,
    });

    const res = await request(app).post('/api/stylist/generate-outfit').send(VALID_BODY);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      success: true,
      data: {
        curated_outfit_ids: ['item-1', 'item-2', 'item-3'],
        styling_advice: 'Roll the sleeves and keep it simple.',
        suitability_score: 0.9,
      },
    });
  });

  it('returns 502 when Claude\'s response fails schema validation', async () => {
    getRetrievalCandidates.mockResolvedValue([{ combinationId: 'combo-0', items: [] }]);
    generateOutfitRecommendation.mockResolvedValue({
      curated_outfit_ids: [],
      styling_advice: '',
      suitability_score: 5,
    });

    const res = await request(app).post('/api/stylist/generate-outfit').send(VALID_BODY);

    expect(res.status).toBe(502);
    expect(res.body.success).toBe(false);
  });

  it('returns 500 when a downstream service throws', async () => {
    getRetrievalCandidates.mockRejectedValue(new Error('ANTHROPIC_API_KEY is not configured'));

    const res = await request(app).post('/api/stylist/generate-outfit').send(VALID_BODY);

    expect(res.status).toBe(500);
    expect(res.body).toEqual({ success: false, error: 'ANTHROPIC_API_KEY is not configured' });
  });
});
