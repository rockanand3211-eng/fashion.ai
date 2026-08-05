import { describe, it, expect, vi, beforeEach } from 'vitest';

const mockCreate = vi.fn();
vi.mock('@anthropic-ai/sdk', () => ({
  default: vi.fn().mockImplementation(function AnthropicMock() {
    return { messages: { create: mockCreate } };
  }),
}));

describe('anthropicProvider.generateStructuredContent', () => {
  beforeEach(() => {
    vi.resetModules();
    mockCreate.mockReset();
    delete process.env.ANTHROPIC_API_KEY;
    delete process.env.ANTHROPIC_MODEL;
  });

  it('throws when ANTHROPIC_API_KEY is not configured', async () => {
    const { generateStructuredContent } = await import('../lib/providers/anthropicProvider.js');

    await expect(
      generateStructuredContent({ prompt: 'hi', responseSchema: {}, toolName: 'x' })
    ).rejects.toThrow('ANTHROPIC_API_KEY is not configured');
  });

  it('sends a text-only prompt via tool-use and returns the parsed tool input', async () => {
    process.env.ANTHROPIC_API_KEY = 'test-key';
    mockCreate.mockResolvedValue({
      content: [{ type: 'tool_use', name: 'my_tool', input: { foo: 'bar' } }],
    });

    const { generateStructuredContent } = await import('../lib/providers/anthropicProvider.js');
    const result = await generateStructuredContent({
      prompt: 'describe this',
      responseSchema: { type: 'object', properties: { foo: { type: 'string' } } },
      toolName: 'my_tool',
      maxTokens: 500,
    });

    expect(result).toEqual({ foo: 'bar' });
    expect(mockCreate).toHaveBeenCalledWith({
      model: 'claude-sonnet-5',
      max_tokens: 500,
      tools: [
        {
          name: 'my_tool',
          description: 'Return the requested structured data.',
          input_schema: { type: 'object', properties: { foo: { type: 'string' } } },
        },
      ],
      tool_choice: { type: 'tool', name: 'my_tool' },
      messages: [{ role: 'user', content: 'describe this' }],
    });
  });

  it('includes an image content block when image is provided', async () => {
    process.env.ANTHROPIC_API_KEY = 'test-key';
    mockCreate.mockResolvedValue({ content: [{ type: 'tool_use', name: 'x', input: { ok: true } }] });

    const { generateStructuredContent } = await import('../lib/providers/anthropicProvider.js');
    await generateStructuredContent({
      prompt: 'analyze',
      image: { base64Data: 'abc', mimeType: 'image/png' },
      responseSchema: {},
      toolName: 'x',
    });

    expect(mockCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        messages: [
          {
            role: 'user',
            content: [
              { type: 'image', source: { type: 'base64', media_type: 'image/png', data: 'abc' } },
              { type: 'text', text: 'analyze' },
            ],
          },
        ],
      })
    );
  });

  it('throws when the model does not return a tool_use block', async () => {
    process.env.ANTHROPIC_API_KEY = 'test-key';
    mockCreate.mockResolvedValue({ content: [{ type: 'text', text: 'no tool call' }] });

    const { generateStructuredContent } = await import('../lib/providers/anthropicProvider.js');
    await expect(
      generateStructuredContent({ prompt: 'hi', responseSchema: {}, toolName: 'x' })
    ).rejects.toThrow('Claude did not return a structured tool_use response');
  });
});
