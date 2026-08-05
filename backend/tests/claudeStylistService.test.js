import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('../lib/aiProvider.js', () => ({
  generateStructuredContent: vi.fn(),
}));

import { generateStructuredContent } from '../lib/aiProvider.js';
import {
  generateOutfitRecommendation,
  generateCuratedOutfit,
  generateCurationWithGap,
} from '../services/claudeStylistService.js';

describe('generateOutfitRecommendation', () => {
  beforeEach(() => vi.clearAllMocks());

  it('passes candidates/weather into the prompt and the right tool name', async () => {
    generateStructuredContent.mockResolvedValue({ curated_outfit_ids: ['a'] });

    const result = await generateOutfitRecommendation([{ combinationId: 'combo-0' }], 'MILD');

    expect(result).toEqual({ curated_outfit_ids: ['a'] });
    const call = generateStructuredContent.mock.calls[0][0];
    expect(call.toolName).toBe('submit_outfit_recommendation');
    expect(call.prompt).toContain('MILD');
    expect(call.prompt).toContain('combo-0');
  });
});

describe('generateCuratedOutfit', () => {
  beforeEach(() => vi.clearAllMocks());

  it('passes items/event/weather into the prompt and the right tool name', async () => {
    generateStructuredContent.mockResolvedValue({ selected_items: {} });

    await generateCuratedOutfit(
      [{ id: 'top-1', category: 'Top', subCategory: 'Tee', color: ['navy'], formalityScore: 3, warmthRating: 2 }],
      'office',
      'MILD'
    );

    const call = generateStructuredContent.mock.calls[0][0];
    expect(call.toolName).toBe('submit_curated_outfit');
    expect(call.prompt).toContain('office');
    expect(call.prompt).toContain('top-1');
  });
});

describe('generateCurationWithGap', () => {
  beforeEach(() => vi.clearAllMocks());

  it('injects the user profile into the prompt when provided', async () => {
    generateStructuredContent.mockResolvedValue({ curated_outfit: {}, missing_item_gap: {} });

    await generateCurationWithGap([], [], 'wedding', 18, {
      bodySilhouette: 'Hourglass',
      skinUndertone: 'Warm',
      rawVisionData: { fitRecommendations: { tops: 'Fitted' } },
    });

    const call = generateStructuredContent.mock.calls[0][0];
    expect(call.toolName).toBe('submit_curated_outfit_with_gap');
    expect(call.prompt).toContain('Hourglass');
    expect(call.prompt).toContain('Fitted');
    expect(call.maxTokens).toBe(2560);
  });

  it('falls back to a no-profile message when userProfile is null', async () => {
    generateStructuredContent.mockResolvedValue({ curated_outfit: {}, missing_item_gap: {} });

    await generateCurationWithGap([], [], 'wedding', 18, null);

    const call = generateStructuredContent.mock.calls[0][0];
    expect(call.prompt).toContain('No body-shape/color profile is on file');
  });

  it('has a nullable recommended_partner_product schema field compatible with both providers', async () => {
    generateStructuredContent.mockResolvedValue({ curated_outfit: {}, missing_item_gap: {} });

    await generateCurationWithGap([], [], 'wedding', 18);

    const call = generateStructuredContent.mock.calls[0][0];
    const gapField = call.responseSchema.properties.missing_item_gap.properties.recommended_partner_product;
    expect(gapField.type).toBe('string');
    expect(gapField.nullable).toBe(true);
  });
});
