import Anthropic from '@anthropic-ai/sdk';

const MODEL = process.env.ANTHROPIC_MODEL || 'claude-sonnet-5';

let client;
function getClient() {
  if (!client) {
    if (!process.env.ANTHROPIC_API_KEY) {
      throw new Error('ANTHROPIC_API_KEY is not configured');
    }
    client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
  }
  return client;
}

/**
 * Anthropic implementation of the provider-agnostic structured-output call
 * — forces a schema-conformant JSON response via tool-use.
 *
 * @param {{prompt: string, image?: {base64Data: string, mimeType: string}, responseSchema: object, toolName: string, maxTokens?: number}} params
 * @returns {Promise<object>}
 */
export async function generateStructuredContent({ prompt, image, responseSchema, toolName, maxTokens = 1024 }) {
  const anthropic = getClient();

  const content = image
    ? [
        { type: 'image', source: { type: 'base64', media_type: image.mimeType, data: image.base64Data } },
        { type: 'text', text: prompt },
      ]
    : prompt;

  const message = await anthropic.messages.create({
    model: MODEL,
    max_tokens: maxTokens,
    tools: [{ name: toolName, description: 'Return the requested structured data.', input_schema: responseSchema }],
    tool_choice: { type: 'tool', name: toolName },
    messages: [{ role: 'user', content }],
  });

  const toolUse = message.content.find((block) => block.type === 'tool_use');
  if (!toolUse) {
    throw new Error('Claude did not return a structured tool_use response');
  }

  return toolUse.input;
}
