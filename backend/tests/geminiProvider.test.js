import { describe, it, expect, vi, beforeEach } from 'vitest';

const mockGenerateContent = vi.fn();

class MockApiError extends Error {
  constructor(status, message) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

vi.mock('@google/genai', () => ({
  GoogleGenAI: vi.fn().mockImplementation(function GoogleGenAIMock() {
    return { models: { generateContent: mockGenerateContent } };
  }),
  ApiError: MockApiError,
}));

describe('geminiProvider.generateStructuredContent', () => {
  beforeEach(() => {
    vi.resetModules();
    mockGenerateContent.mockReset();
    delete process.env.GEMINI_API_KEY;
    delete process.env.GEMINI_MODEL;
  });

  it('throws when GEMINI_API_KEY is not configured', async () => {
    const { generateStructuredContent } = await import('../lib/providers/geminiProvider.js');

    await expect(generateStructuredContent({ prompt: 'hi', responseSchema: {} })).rejects.toThrow(
      'GEMINI_API_KEY is not configured'
    );
  });

  it('sends a text-only prompt (using the first model in the fallback chain) and parses the JSON response', async () => {
    process.env.GEMINI_API_KEY = 'test-key';
    mockGenerateContent.mockResolvedValue({ text: JSON.stringify({ foo: 'bar' }) });

    const { generateStructuredContent } = await import('../lib/providers/geminiProvider.js');
    const result = await generateStructuredContent({
      prompt: 'describe this',
      responseSchema: { type: 'object', properties: { foo: { type: 'string' } } },
      maxTokens: 500,
    });

    expect(result).toEqual({ foo: 'bar' });
    expect(mockGenerateContent).toHaveBeenCalledTimes(1);
    expect(mockGenerateContent).toHaveBeenCalledWith({
      model: 'gemini-flash-latest',
      contents: [{ role: 'user', parts: [{ text: 'describe this' }] }],
      config: {
        responseMimeType: 'application/json',
        responseJsonSchema: { type: 'object', properties: { foo: { type: 'string' } } },
        maxOutputTokens: 500,
        thinkingConfig: { thinkingBudget: 128 },
      },
    });
  });

  it('tries GEMINI_MODEL first when set, ahead of the built-in fallback chain', async () => {
    process.env.GEMINI_API_KEY = 'test-key';
    process.env.GEMINI_MODEL = 'gemini-custom-model';
    mockGenerateContent.mockResolvedValue({ text: '{"ok":true}' });

    const { generateStructuredContent } = await import('../lib/providers/geminiProvider.js');
    await generateStructuredContent({ prompt: 'hi', responseSchema: {} });

    expect(mockGenerateContent).toHaveBeenCalledWith(expect.objectContaining({ model: 'gemini-custom-model' }));
  });

  it('includes an inlineData part when image is provided', async () => {
    process.env.GEMINI_API_KEY = 'test-key';
    mockGenerateContent.mockResolvedValue({ text: '{"ok":true}' });

    const { generateStructuredContent } = await import('../lib/providers/geminiProvider.js');
    await generateStructuredContent({
      prompt: 'analyze',
      image: { base64Data: 'abc', mimeType: 'image/png' },
      responseSchema: {},
    });

    expect(mockGenerateContent).toHaveBeenCalledWith(
      expect.objectContaining({
        contents: [
          {
            role: 'user',
            parts: [{ inlineData: { data: 'abc', mimeType: 'image/png' } }, { text: 'analyze' }],
          },
        ],
      })
    );
  });

  it('throws when Gemini returns no text', async () => {
    process.env.GEMINI_API_KEY = 'test-key';
    mockGenerateContent.mockResolvedValue({ text: undefined });

    const { generateStructuredContent } = await import('../lib/providers/geminiProvider.js');
    await expect(generateStructuredContent({ prompt: 'hi', responseSchema: {} })).rejects.toThrow(
      'Gemini did not return a structured response'
    );
  });

  it('throws when Gemini returns non-JSON text', async () => {
    process.env.GEMINI_API_KEY = 'test-key';
    mockGenerateContent.mockResolvedValue({ text: 'not json' });

    const { generateStructuredContent } = await import('../lib/providers/geminiProvider.js');
    await expect(generateStructuredContent({ prompt: 'hi', responseSchema: {} })).rejects.toThrow(
      'Gemini returned a response that was not valid JSON'
    );
  });

  it('falls back to the next model in the chain on a 429 (quota exhausted)', async () => {
    process.env.GEMINI_API_KEY = 'test-key';
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    mockGenerateContent
      .mockRejectedValueOnce(new MockApiError(429, 'quota exceeded'))
      .mockResolvedValueOnce({ text: '{"ok":true}' });

    const { generateStructuredContent } = await import('../lib/providers/geminiProvider.js');
    const result = await generateStructuredContent({ prompt: 'hi', responseSchema: {} });

    expect(result).toEqual({ ok: true });
    expect(mockGenerateContent).toHaveBeenCalledTimes(2);
    expect(mockGenerateContent.mock.calls[0][0].model).toBe('gemini-flash-latest');
    expect(mockGenerateContent.mock.calls[1][0].model).toBe('gemini-flash-lite-latest');
    expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining('falling back'), expect.anything());
    warnSpy.mockRestore();
  });

  it('falls back on a 404 (model deprecated/unavailable for this account)', async () => {
    process.env.GEMINI_API_KEY = 'test-key';
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    mockGenerateContent
      .mockRejectedValueOnce(new MockApiError(404, 'model not found'))
      .mockResolvedValueOnce({ text: '{"ok":true}' });

    const { generateStructuredContent } = await import('../lib/providers/geminiProvider.js');
    const result = await generateStructuredContent({ prompt: 'hi', responseSchema: {} });

    expect(result).toEqual({ ok: true });
    expect(mockGenerateContent).toHaveBeenCalledTimes(2);
  });

  it('does not fall back on a non-retryable error (e.g. 400 invalid argument) — rethrows immediately', async () => {
    process.env.GEMINI_API_KEY = 'test-key';
    mockGenerateContent.mockRejectedValueOnce(new MockApiError(400, 'invalid argument'));

    const { generateStructuredContent } = await import('../lib/providers/geminiProvider.js');
    await expect(generateStructuredContent({ prompt: 'hi', responseSchema: {} })).rejects.toThrow(
      'invalid argument'
    );
    expect(mockGenerateContent).toHaveBeenCalledTimes(1);
  });

  it('throws the last error when every model in the chain is exhausted', async () => {
    process.env.GEMINI_API_KEY = 'test-key';
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    mockGenerateContent.mockRejectedValue(new MockApiError(429, 'quota exceeded everywhere'));

    const { generateStructuredContent } = await import('../lib/providers/geminiProvider.js');
    await expect(generateStructuredContent({ prompt: 'hi', responseSchema: {} })).rejects.toThrow(
      'quota exceeded everywhere'
    );
    // gemini-flash-latest, gemini-flash-lite-latest, gemini-2.0-flash
    expect(mockGenerateContent).toHaveBeenCalledTimes(3);
  });
});
