import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('../lib/aiProvider.js', () => ({
  generateStructuredContent: vi.fn(),
}));

import { generateStructuredContent } from '../lib/aiProvider.js';
import { extractStyleProfileFromPhoto, VISION_PROFILE_PROMPT } from '../services/profileVisionService.js';

describe('extractStyleProfileFromPhoto', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('sends the exact required prompt text alongside the image', async () => {
    generateStructuredContent.mockResolvedValue({ bodyShape: 'Hourglass' });

    const result = await extractStyleProfileFromPhoto('base64bytes', 'image/png');

    expect(result).toEqual({ bodyShape: 'Hourglass' });
    expect(generateStructuredContent).toHaveBeenCalledWith(
      expect.objectContaining({
        prompt: VISION_PROFILE_PROMPT,
        image: { base64Data: 'base64bytes', mimeType: 'image/png' },
        toolName: 'submit_profile_extraction',
      })
    );
  });

  it('exports the literal spec prompt text unchanged', () => {
    expect(VISION_PROFILE_PROMPT).toContain(
      'Analyze this full-body photo for fashion styling and silhouette profiling.'
    );
    expect(VISION_PROFILE_PROMPT).toContain(
      '"bodyShape": "Hourglass" | "Pear" | "Inverted Triangle" | "Rectangle" | "Apple" | "Athletic"'
    );
  });
});
