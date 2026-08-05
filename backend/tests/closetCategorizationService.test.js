import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('../lib/aiProvider.js', () => ({
  generateStructuredContent: vi.fn(),
}));

import { generateStructuredContent } from '../lib/aiProvider.js';
import { categorizeClothingImage } from '../services/closetCategorizationService.js';

describe('categorizeClothingImage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('calls generateStructuredContent with the image, prompt, schema, and tool name', async () => {
    generateStructuredContent.mockResolvedValue({ category: 'Top' });

    const result = await categorizeClothingImage('base64bytes', 'image/jpeg');

    expect(result).toEqual({ category: 'Top' });
    expect(generateStructuredContent).toHaveBeenCalledWith(
      expect.objectContaining({
        image: { base64Data: 'base64bytes', mimeType: 'image/jpeg' },
        toolName: 'submit_clothing_item_metadata',
        maxTokens: 512,
      })
    );

    const call = generateStructuredContent.mock.calls[0][0];
    expect(call.prompt).toMatch(/single clothing item/);
    expect(call.responseSchema.required).toEqual(['category', 'sub_category', 'dominant_colors']);
  });
});
