import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';

process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-jwt-secret';

vi.mock('../config/db.js', () => ({ default: vi.fn() }));
vi.mock('../lib/prisma.js', () => ({
  default: { userProfile: { upsert: vi.fn() } },
}));
vi.mock('../services/profileVisionService.js', () => ({
  extractStyleProfileFromPhoto: vi.fn(),
}));

const { default: prisma } = await import('../lib/prisma.js');
const { extractStyleProfileFromPhoto } = await import('../services/profileVisionService.js');
const { extractPhotoProfile } = await import('../controllers/userProfileController.js');
const { default: app } = await import('../app.js');

const AUTH_TOKEN = jwt.sign({ sub: 'user-1' }, process.env.JWT_SECRET);

const VALID_EXTRACTION = {
  bodyShape: 'Hourglass',
  skinUndertone: 'Warm',
  recommendedColorPalette: ['emerald', 'cream'],
  silhouetteNotes: 'Balanced shoulders and hips with a defined waist.',
  fitRecommendations: { tops: 'Fitted waist', bottoms: 'High-waisted straight leg' },
};

function mockRes() {
  const res = {};
  res.status = vi.fn().mockReturnValue(res);
  res.json = vi.fn().mockReturnValue(res);
  return res;
}

describe('POST /api/v1/user/profile/extract-photo (base64 JSON body)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('rejects a request with no Authorization header', async () => {
    const res = await request(app)
      .post('/api/v1/user/profile/extract-photo')
      .send({ imageBase64: 'abc123' });

    expect(res.status).toBe(401);
  });

  it('rejects a request with no image at all', async () => {
    const res = await request(app)
      .post('/api/v1/user/profile/extract-photo')
      .set('Authorization', `Bearer ${AUTH_TOKEN}`)
      .send({});

    expect(res.status).toBe(400);
    expect(extractStyleProfileFromPhoto).not.toHaveBeenCalled();
  });

  it('extracts a profile from a base64 photo and upserts it', async () => {
    extractStyleProfileFromPhoto.mockResolvedValue(VALID_EXTRACTION);
    const savedProfile = { id: 'profile-1', userId: 'user-1', ...VALID_EXTRACTION };
    prisma.userProfile.upsert.mockResolvedValue(savedProfile);

    const res = await request(app)
      .post('/api/v1/user/profile/extract-photo')
      .set('Authorization', `Bearer ${AUTH_TOKEN}`)
      .send({ imageBase64: 'data:image/jpeg;base64,abc123' });

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ success: true, profile: savedProfile });
    expect(extractStyleProfileFromPhoto).toHaveBeenCalledWith('abc123', 'image/jpeg');
    expect(prisma.userProfile.upsert).toHaveBeenCalledWith({
      where: { userId: 'user-1' },
      update: {
        bodySilhouette: 'Hourglass',
        skinUndertone: 'Warm',
        colorPalette: ['emerald', 'cream'],
        rawVisionData: VALID_EXTRACTION,
      },
      create: {
        userId: 'user-1',
        bodySilhouette: 'Hourglass',
        skinUndertone: 'Warm',
        colorPalette: ['emerald', 'cream'],
        rawVisionData: VALID_EXTRACTION,
      },
    });
  });

  it('returns 502 when the Claude Vision response fails schema validation', async () => {
    extractStyleProfileFromPhoto.mockResolvedValue({ bodyShape: 'NotAShape' });

    const res = await request(app)
      .post('/api/v1/user/profile/extract-photo')
      .set('Authorization', `Bearer ${AUTH_TOKEN}`)
      .send({ imageBase64: 'abc123' });

    expect(res.status).toBe(502);
    expect(prisma.userProfile.upsert).not.toHaveBeenCalled();
  });

  it('returns 500 when a downstream service throws', async () => {
    extractStyleProfileFromPhoto.mockRejectedValue(new Error('ANTHROPIC_API_KEY is not configured'));

    const res = await request(app)
      .post('/api/v1/user/profile/extract-photo')
      .set('Authorization', `Bearer ${AUTH_TOKEN}`)
      .send({ imageBase64: 'abc123' });

    expect(res.status).toBe(500);
    expect(res.body).toEqual({ success: false, error: 'ANTHROPIC_API_KEY is not configured' });
  });
});

describe('extractPhotoProfile (direct call, multer in-memory file path)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('reads the in-memory multer buffer and never touches disk', async () => {
    extractStyleProfileFromPhoto.mockResolvedValue(VALID_EXTRACTION);
    const savedProfile = { id: 'profile-2', userId: 'user-1', ...VALID_EXTRACTION };
    prisma.userProfile.upsert.mockResolvedValue(savedProfile);

    const req = {
      file: { buffer: Buffer.from('fake-photo-bytes'), mimetype: 'image/png' },
      body: {},
      user: { id: 'user-1' },
    };
    const res = mockRes();

    await extractPhotoProfile(req, res);

    expect(extractStyleProfileFromPhoto).toHaveBeenCalledWith(
      Buffer.from('fake-photo-bytes').toString('base64'),
      'image/png'
    );
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith({ success: true, profile: savedProfile });
  });
});
