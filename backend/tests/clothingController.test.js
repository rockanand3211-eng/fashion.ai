import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';

process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-jwt-secret';

vi.mock('../config/db.js', () => ({ default: vi.fn() }));
vi.mock('../lib/prisma.js', () => ({
  default: { clothingItem: { create: vi.fn(), findMany: vi.fn() } },
}));
vi.mock('../controllers/closetController.js', () => ({
  uploadAndCategorize: vi.fn((req, res) => res.status(200).json({ success: true, item: { id: 'auto-item' } })),
}));

const { default: prisma } = await import('../lib/prisma.js');
const { uploadAndCategorize } = await import('../controllers/closetController.js');
const { default: app } = await import('../app.js');

const AUTH_TOKEN = jwt.sign({ sub: 'user-1' }, process.env.JWT_SECRET);

const MANUAL_ITEM = {
  name: 'Slim Navy Jeans',
  category: 'Bottom',
  subCategory: 'Jeans',
  silhouette: 'Slim',
  dominantColors: ['Navy'],
  formalityScore: 4,
  warmthRating: 3,
  imageUrl: '/uploads/jeans.jpg',
};

describe('POST /api/clothing', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('rejects a request with no Authorization header', async () => {
    const res = await request(app).post('/api/clothing').send(MANUAL_ITEM);
    expect(res.status).toBe(401);
  });

  it('delegates to uploadAndCategorize when a base64 image is provided', async () => {
    const res = await request(app)
      .post('/api/clothing')
      .set('Authorization', `Bearer ${AUTH_TOKEN}`)
      .send({ imageBase64: 'abc123' });

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ success: true, item: { id: 'auto-item' } });
    expect(uploadAndCategorize).toHaveBeenCalledOnce();
    expect(prisma.clothingItem.create).not.toHaveBeenCalled();
  });

  it('creates an item directly from valid manual metadata', async () => {
    const createdItem = { id: 'item-1', userId: 'user-1', ...MANUAL_ITEM };
    prisma.clothingItem.create.mockResolvedValue(createdItem);

    const res = await request(app)
      .post('/api/clothing')
      .set('Authorization', `Bearer ${AUTH_TOKEN}`)
      .send(MANUAL_ITEM);

    expect(res.status).toBe(201);
    expect(res.body).toEqual({ success: true, item: createdItem });
    expect(prisma.clothingItem.create).toHaveBeenCalledWith({
      data: { userId: 'user-1', ...MANUAL_ITEM },
    });
    expect(uploadAndCategorize).not.toHaveBeenCalled();
  });

  it('rejects manual metadata missing required fields', async () => {
    const res = await request(app)
      .post('/api/clothing')
      .set('Authorization', `Bearer ${AUTH_TOKEN}`)
      .send({ name: 'Incomplete Item' });

    expect(res.status).toBe(400);
    expect(prisma.clothingItem.create).not.toHaveBeenCalled();
  });

  it('rejects an invalid silhouette value in manual metadata', async () => {
    const res = await request(app)
      .post('/api/clothing')
      .set('Authorization', `Bearer ${AUTH_TOKEN}`)
      .send({ ...MANUAL_ITEM, silhouette: 'NotARealSilhouette' });

    expect(res.status).toBe(400);
  });
});

describe('GET /api/clothing', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('rejects a request with no Authorization header', async () => {
    const res = await request(app).get('/api/clothing');
    expect(res.status).toBe(401);
  });

  it('lists the user wardrobe with no filters', async () => {
    const items = [{ id: 'item-1' }, { id: 'item-2' }];
    prisma.clothingItem.findMany.mockResolvedValue(items);

    const res = await request(app).get('/api/clothing').set('Authorization', `Bearer ${AUTH_TOKEN}`);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ success: true, items });
    expect(prisma.clothingItem.findMany).toHaveBeenCalledWith({
      where: { userId: 'user-1' },
      orderBy: { lastWornAt: { sort: 'asc', nulls: 'first' } },
    });
  });

  it('filters by category and warmth range', async () => {
    prisma.clothingItem.findMany.mockResolvedValue([]);

    await request(app)
      .get('/api/clothing?category=Top&minWarmth=2&maxWarmth=4')
      .set('Authorization', `Bearer ${AUTH_TOKEN}`);

    expect(prisma.clothingItem.findMany).toHaveBeenCalledWith({
      where: { userId: 'user-1', category: 'Top', warmthRating: { gte: 2, lte: 4 } },
      orderBy: { lastWornAt: { sort: 'asc', nulls: 'first' } },
    });
  });

  it('filters by isLaundry', async () => {
    prisma.clothingItem.findMany.mockResolvedValue([]);

    await request(app).get('/api/clothing?isLaundry=true').set('Authorization', `Bearer ${AUTH_TOKEN}`);

    expect(prisma.clothingItem.findMany).toHaveBeenCalledWith({
      where: { userId: 'user-1', isLaundry: true },
      orderBy: { lastWornAt: { sort: 'asc', nulls: 'first' } },
    });
  });

  it('rejects an invalid category filter', async () => {
    const res = await request(app)
      .get('/api/clothing?category=NotACategory')
      .set('Authorization', `Bearer ${AUTH_TOKEN}`);

    expect(res.status).toBe(400);
    expect(prisma.clothingItem.findMany).not.toHaveBeenCalled();
  });

  it('returns 500 when Prisma throws', async () => {
    prisma.clothingItem.findMany.mockRejectedValue(new Error('DB unreachable'));

    const res = await request(app).get('/api/clothing').set('Authorization', `Bearer ${AUTH_TOKEN}`);

    expect(res.status).toBe(500);
    expect(res.body).toEqual({ success: false, error: 'DB unreachable' });
  });
});
