import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';

process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-jwt-secret';

vi.mock('../config/db.js', () => ({ default: vi.fn() }));
vi.mock('../services/wardrobeService.js', () => ({
  getActiveClothingItems: vi.fn(),
}));
vi.mock('../services/partnerCatalogService.js', () => ({
  getPartnerProductCandidates: vi.fn(),
}));
vi.mock('../services/userProfileService.js', () => ({
  getUserProfile: vi.fn(),
}));
vi.mock('../services/claudeStylistService.js', () => ({
  generateOutfitRecommendation: vi.fn(),
  generateCuratedOutfit: vi.fn(),
  generateCurationWithGap: vi.fn(),
}));

const { getActiveClothingItems } = await import('../services/wardrobeService.js');
const { getPartnerProductCandidates } = await import('../services/partnerCatalogService.js');
const { getUserProfile } = await import('../services/userProfileService.js');
const { generateCurationWithGap } = await import('../services/claudeStylistService.js');
const { default: app } = await import('../app.js');

const AUTH_TOKEN = jwt.sign({ sub: 'user-1' }, process.env.JWT_SECRET);
const VALID_BODY = { event: 'wedding', weather_temp: 18 };

function closetFixture() {
  return [
    { id: 'top-1', category: 'Top', subCategory: 'Dress Shirt', dominantColors: ['white'], formalityScore: 8, warmthRating: 2, usageCount: 2, lastWornAt: null },
    { id: 'bottom-1', category: 'Bottom', subCategory: 'Trousers', dominantColors: ['black'], formalityScore: 8, warmthRating: 2, usageCount: 4, lastWornAt: null },
    { id: 'foot-1', category: 'Footwear', subCategory: 'Oxfords', dominantColors: ['black'], formalityScore: 9, warmthRating: 1, usageCount: 1, lastWornAt: null },
  ];
}

describe('POST /api/v1/stylist/curate-and-complete', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getPartnerProductCandidates.mockResolvedValue([]);
    getUserProfile.mockResolvedValue(null);
  });

  it('rejects a request with no Authorization header', async () => {
    const res = await request(app).post('/api/v1/stylist/curate-and-complete').send(VALID_BODY);

    expect(res.status).toBe(401);
    expect(getActiveClothingItems).not.toHaveBeenCalled();
  });

  it('rejects an invalid body', async () => {
    const res = await request(app)
      .post('/api/v1/stylist/curate-and-complete')
      .set('Authorization', `Bearer ${AUTH_TOKEN}`)
      .send({ event: '', weather_temp: 'cold' });

    expect(res.status).toBe(400);
  });

  it('returns a clean fallback message when the closet is missing a required slot', async () => {
    getActiveClothingItems.mockResolvedValue([
      { id: 'top-1', category: 'Top' },
      // no Bottom or Footwear
    ]);

    const res = await request(app)
      .post('/api/v1/stylist/curate-and-complete')
      .set('Authorization', `Bearer ${AUTH_TOKEN}`)
      .send(VALID_BODY);

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ success: true, data: null });
    expect(res.body.message).toMatch(/Not enough active/);
    expect(generateCurationWithGap).not.toHaveBeenCalled();
  });

  it('curates an outfit and gap recommendation from Claude', async () => {
    getActiveClothingItems.mockResolvedValue(closetFixture());
    getPartnerProductCandidates.mockResolvedValue([{ id: 'partner-1', category: 'Outerwear' }]);
    generateCurationWithGap.mockResolvedValue({
      curated_outfit: { top: 'top-1', bottom: 'bottom-1', footwear: 'foot-1', styling_notes: 'Sharp and formal.' },
      missing_item_gap: { reason: 'A tailored blazer would elevate the look.', recommended_partner_product: 'partner-1' },
    });

    const res = await request(app)
      .post('/api/v1/stylist/curate-and-complete')
      .set('Authorization', `Bearer ${AUTH_TOKEN}`)
      .send(VALID_BODY);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      success: true,
      data: {
        curated_outfit: { top: 'top-1', bottom: 'bottom-1', footwear: 'foot-1', styling_notes: 'Sharp and formal.' },
        missing_item_gap: {
          reason: 'A tailored blazer would elevate the look.',
          recommended_partner_product: 'partner-1',
        },
      },
    });
    expect(generateCurationWithGap).toHaveBeenCalledWith(
      closetFixture(),
      [{ id: 'partner-1', category: 'Outerwear' }],
      'wedding',
      18,
      null
    );
  });

  it('fetches and injects the user profile when one exists', async () => {
    getActiveClothingItems.mockResolvedValue(closetFixture());
    const profile = {
      bodySilhouette: 'Hourglass',
      skinUndertone: 'Warm',
      rawVisionData: { fitRecommendations: { tops: 'Fitted', bottoms: 'High-waisted' } },
    };
    getUserProfile.mockResolvedValue(profile);
    generateCurationWithGap.mockResolvedValue({
      curated_outfit: { top: 'top-1', bottom: 'bottom-1', footwear: 'foot-1', styling_notes: 'Fitted for the silhouette.' },
      missing_item_gap: { reason: 'Nothing missing.', recommended_partner_product: null },
    });

    const res = await request(app)
      .post('/api/v1/stylist/curate-and-complete')
      .set('Authorization', `Bearer ${AUTH_TOKEN}`)
      .send(VALID_BODY);

    expect(res.status).toBe(200);
    expect(getUserProfile).toHaveBeenCalledWith('user-1');
    expect(generateCurationWithGap).toHaveBeenCalledWith(closetFixture(), [], 'wedding', 18, profile);
  });

  it('allows recommended_partner_product to be null when nothing is missing', async () => {
    getActiveClothingItems.mockResolvedValue(closetFixture());
    generateCurationWithGap.mockResolvedValue({
      curated_outfit: { top: 'top-1', bottom: 'bottom-1', footwear: 'foot-1', styling_notes: 'Complete as-is.' },
      missing_item_gap: { reason: 'The closet already covers this look.', recommended_partner_product: null },
    });

    const res = await request(app)
      .post('/api/v1/stylist/curate-and-complete')
      .set('Authorization', `Bearer ${AUTH_TOKEN}`)
      .send(VALID_BODY);

    expect(res.status).toBe(200);
    expect(res.body.data.missing_item_gap.recommended_partner_product).toBeNull();
  });

  it('returns 502 when the Claude response fails schema validation', async () => {
    getActiveClothingItems.mockResolvedValue(closetFixture());
    generateCurationWithGap.mockResolvedValue({ curated_outfit: {}, missing_item_gap: {} });

    const res = await request(app)
      .post('/api/v1/stylist/curate-and-complete')
      .set('Authorization', `Bearer ${AUTH_TOKEN}`)
      .send(VALID_BODY);

    expect(res.status).toBe(502);
  });

  it('returns 500 when a downstream service throws', async () => {
    getActiveClothingItems.mockRejectedValue(new Error('DB unreachable'));

    const res = await request(app)
      .post('/api/v1/stylist/curate-and-complete')
      .set('Authorization', `Bearer ${AUTH_TOKEN}`)
      .send(VALID_BODY);

    expect(res.status).toBe(500);
    expect(res.body).toEqual({ success: false, error: 'DB unreachable' });
  });
});
