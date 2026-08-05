import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('../lib/aiProvider.js', () => ({
  generateStructuredContent: vi.fn(),
}));

import { generateStructuredContent } from '../lib/aiProvider.js';
import {
  filterByWeatherConstraints,
  isSilhouetteCompatible,
  groupByCategory,
  postValidateOutfit,
  generateStyledOutfit,
  HOT_TEMP_THRESHOLD_C,
  HEAVY_OUTERWEAR_WARMTH_THRESHOLD,
} from '../services/recommendationService.js';

function item(overrides) {
  return {
    id: 'id',
    name: 'Item',
    category: 'Top',
    subCategory: 'T-Shirt',
    dominantColors: ['Black'],
    formalityScore: 5,
    warmthRating: 3,
    silhouette: 'Slim',
    texture: 'Cotton',
    usageHistory: [],
    ...overrides,
  };
}

describe('filterByWeatherConstraints', () => {
  it('leaves the wardrobe untouched below the hot threshold', () => {
    const wardrobe = [item({ id: 'coat', category: 'Outerwear', warmthRating: 9 })];

    const result = filterByWeatherConstraints(wardrobe, HOT_TEMP_THRESHOLD_C - 1);

    expect(result).toEqual(wardrobe);
  });

  it('excludes heavy outerwear (warmthRating > 6) when it is hot', () => {
    const wardrobe = [
      item({ id: 'heavy-coat', category: 'Outerwear', warmthRating: HEAVY_OUTERWEAR_WARMTH_THRESHOLD + 1 }),
      item({ id: 'light-jacket', category: 'Outerwear', warmthRating: HEAVY_OUTERWEAR_WARMTH_THRESHOLD }),
      item({ id: 'top', category: 'Top', warmthRating: 9 }),
    ];

    const result = filterByWeatherConstraints(wardrobe, HOT_TEMP_THRESHOLD_C);

    expect(result.map((i) => i.id)).toEqual(['light-jacket', 'top']);
  });
});

describe('isSilhouetteCompatible', () => {
  it('rejects two voluminous silhouettes paired together', () => {
    expect(isSilhouetteCompatible('Oversized', 'Boxy')).toBe(false);
    expect(isSilhouetteCompatible('Boxy', 'Boxy')).toBe(false);
    expect(isSilhouetteCompatible('Oversized', 'Oversized')).toBe(false);
  });

  it('allows a fitted top with a relaxed bottom (and other combinations)', () => {
    expect(isSilhouetteCompatible('Slim', 'A-Line')).toBe(true);
    expect(isSilhouetteCompatible('Tailored', 'Oversized')).toBe(true);
    expect(isSilhouetteCompatible('Slim', 'Tailored')).toBe(true);
  });
});

describe('groupByCategory', () => {
  it('groups items by their category', () => {
    const wardrobe = [item({ id: 't1', category: 'Top' }), item({ id: 'b1', category: 'Bottom' })];

    expect(groupByCategory(wardrobe)).toEqual({
      Top: [wardrobe[0]],
      Bottom: [wardrobe[1]],
    });
  });
});

describe('postValidateOutfit', () => {
  const wardrobe = [
    item({ id: 't1', category: 'Top', silhouette: 'Slim' }),
    item({ id: 'b1', category: 'Bottom', silhouette: 'A-Line' }),
    item({ id: 'f1', category: 'Footwear', silhouette: 'Tailored' }),
    item({ id: 'o1', category: 'Outerwear', silhouette: 'Boxy', warmthRating: 9 }),
    item({ id: 'not-a-top', category: 'Bottom' }),
  ];
  const wardrobeById = new Map(wardrobe.map((i) => [i.id, i]));

  it('returns no violations for a fully valid, weather-appropriate outfit', () => {
    const violations = postValidateOutfit(
      { topId: 't1', bottomId: 'b1', outerwearId: null, footwearId: 'f1' },
      wardrobeById,
      { ambientTempC: 10 }
    );

    expect(violations).toEqual([]);
  });

  it('flags an id that does not match its expected slot category', () => {
    const violations = postValidateOutfit(
      { topId: 'not-a-top', bottomId: 'b1', outerwearId: null, footwearId: 'f1' },
      wardrobeById,
      { ambientTempC: 10 }
    );

    expect(violations.some((v) => v.includes('topId'))).toBe(true);
  });

  it('flags a contradictory voluminous top+bottom silhouette pairing', () => {
    const violations = postValidateOutfit(
      { topId: 't1', bottomId: 'b1', outerwearId: null, footwearId: 'f1' },
      new Map([
        ...wardrobeById,
        ['t1', item({ id: 't1', category: 'Top', silhouette: 'Oversized' })],
        ['b1', item({ id: 'b1', category: 'Bottom', silhouette: 'Boxy' })],
      ]),
      { ambientTempC: 10 }
    );

    expect(violations.some((v) => v.includes('voluminous overlap'))).toBe(true);
  });

  it('flags heavy outerwear selected on a hot day even if not in the pre-filtered pool', () => {
    const violations = postValidateOutfit(
      { topId: 't1', bottomId: 'b1', outerwearId: 'o1', footwearId: 'f1' },
      wardrobeById,
      { ambientTempC: HOT_TEMP_THRESHOLD_C }
    );

    expect(violations.some((v) => v.includes('warmthRating'))).toBe(true);
  });
});

describe('generateStyledOutfit', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  function wardrobeFixture() {
    return [
      item({ id: 't1', category: 'Top', silhouette: 'Slim', warmthRating: 3 }),
      item({ id: 'b1', category: 'Bottom', silhouette: 'A-Line', warmthRating: 2 }),
      item({ id: 'f1', category: 'Footwear', silhouette: 'Tailored', warmthRating: 2 }),
      item({ id: 'heavy-coat', category: 'Outerwear', silhouette: 'Boxy', warmthRating: 9 }),
    ];
  }

  const userProfile = { bodySilhouette: 'Hourglass', skinUndertone: 'Warm', stylePreferences: ['minimalist'] };

  it('returns a clean fallback when weather filtering leaves no full outfit', async () => {
    const wardrobe = [item({ id: 'only-outerwear', category: 'Outerwear', warmthRating: 9 })];

    const result = await generateStyledOutfit({ userProfile, weather: { ambientTempC: 30 }, wardrobe });

    expect(result).toEqual({
      success: false,
      code: 'NO_CANDIDATES',
      error: expect.stringContaining('Not enough weather-appropriate'),
    });
    expect(generateStructuredContent).not.toHaveBeenCalled();
  });

  it('returns success with the AI pick when it passes schema + post-validation', async () => {
    generateStructuredContent.mockResolvedValue({
      selectedOutfit: { topId: 't1', bottomId: 'b1', outerwearId: null, footwearId: 'f1' },
      stylingRationale: 'Clean and breathable for hot weather, flattering for an hourglass shape.',
      missingPieceRecommendation: { itemType: 'sunglasses', reason: 'Adds polish and sun protection.' },
    });

    const result = await generateStyledOutfit({
      userProfile,
      weather: { ambientTempC: 30 },
      wardrobe: wardrobeFixture(),
    });

    expect(result.success).toBe(true);
    expect(result.data.selectedOutfit).toEqual({
      topId: 't1',
      bottomId: 'b1',
      outerwearId: null,
      footwearId: 'f1',
    });

    // The heavy coat must never have been offered to the model as a candidate.
    const promptSent = generateStructuredContent.mock.calls[0][0].prompt;
    expect(promptSent).not.toContain('heavy-coat');
  });

  it('returns failure when the AI response fails schema validation', async () => {
    generateStructuredContent.mockResolvedValue({ selectedOutfit: { topId: 't1' } });

    const result = await generateStyledOutfit({
      userProfile,
      weather: { ambientTempC: 30 },
      wardrobe: wardrobeFixture(),
    });

    expect(result.success).toBe(false);
    expect(result.code).toBe('SCHEMA_INVALID');
    expect(result.error).toMatch(/schema validation/);
  });

  it('returns failure when the AI pick violates post-validation constraints', async () => {
    generateStructuredContent.mockResolvedValue({
      selectedOutfit: { topId: 't1', bottomId: 'b1', outerwearId: 'heavy-coat', footwearId: 'f1' },
      stylingRationale: 'x',
      missingPieceRecommendation: { itemType: 'belt', reason: 'x' },
    });

    const result = await generateStyledOutfit({
      userProfile,
      weather: { ambientTempC: 30 },
      wardrobe: wardrobeFixture(),
    });

    expect(result.success).toBe(false);
    expect(result.code).toBe('POST_VALIDATION_FAILED');
    expect(result.error).toMatch(/post-validation/);
    expect(result.details.some((v) => v.includes('warmthRating'))).toBe(true);
  });
});
