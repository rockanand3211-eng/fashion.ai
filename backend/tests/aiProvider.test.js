import { describe, it, expect, vi, beforeEach, afterAll } from 'vitest';

vi.mock('../lib/providers/anthropicProvider.js', () => ({
  generateStructuredContent: vi.fn(),
}));
vi.mock('../lib/providers/geminiProvider.js', () => ({
  generateStructuredContent: vi.fn(),
}));

const anthropicProvider = await import('../lib/providers/anthropicProvider.js');
const geminiProvider = await import('../lib/providers/geminiProvider.js');
const { generateStructuredContent } = await import('../lib/aiProvider.js');

describe('aiProvider.generateStructuredContent (AI_PROVIDER switch)', () => {
  const originalProvider = process.env.AI_PROVIDER;

  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterAll(() => {
    if (originalProvider === undefined) {
      delete process.env.AI_PROVIDER;
    } else {
      process.env.AI_PROVIDER = originalProvider;
    }
  });

  it('defaults to gemini when AI_PROVIDER is unset', async () => {
    delete process.env.AI_PROVIDER;
    geminiProvider.generateStructuredContent.mockResolvedValue({ ok: 'gemini' });

    const params = { prompt: 'hi', responseSchema: {}, toolName: 'x' };
    const result = await generateStructuredContent(params);

    expect(result).toEqual({ ok: 'gemini' });
    expect(geminiProvider.generateStructuredContent).toHaveBeenCalledWith(params);
    expect(anthropicProvider.generateStructuredContent).not.toHaveBeenCalled();
  });

  it('routes to gemini when AI_PROVIDER=gemini', async () => {
    process.env.AI_PROVIDER = 'gemini';
    geminiProvider.generateStructuredContent.mockResolvedValue({ ok: 'gemini' });

    const result = await generateStructuredContent({ prompt: 'hi', responseSchema: {}, toolName: 'x' });

    expect(result).toEqual({ ok: 'gemini' });
  });

  it('routes to anthropic when AI_PROVIDER=anthropic', async () => {
    process.env.AI_PROVIDER = 'anthropic';
    anthropicProvider.generateStructuredContent.mockResolvedValue({ ok: 'anthropic' });

    const result = await generateStructuredContent({ prompt: 'hi', responseSchema: {}, toolName: 'x' });

    expect(result).toEqual({ ok: 'anthropic' });
    expect(geminiProvider.generateStructuredContent).not.toHaveBeenCalled();
  });

  it('is case-insensitive', async () => {
    process.env.AI_PROVIDER = 'ANTHROPIC';
    anthropicProvider.generateStructuredContent.mockResolvedValue({ ok: true });

    await generateStructuredContent({ prompt: 'hi', responseSchema: {}, toolName: 'x' });

    expect(anthropicProvider.generateStructuredContent).toHaveBeenCalled();
  });

  it('throws a clear error for an unsupported AI_PROVIDER value', async () => {
    process.env.AI_PROVIDER = 'openai';

    await expect(generateStructuredContent({ prompt: 'hi', responseSchema: {}, toolName: 'x' })).rejects.toThrow(
      'Unsupported AI_PROVIDER: "openai"'
    );
  });
});
