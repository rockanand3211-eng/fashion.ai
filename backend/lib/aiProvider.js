import * as anthropicProvider from './providers/anthropicProvider.js';
import * as geminiProvider from './providers/geminiProvider.js';

const PROVIDERS = {
  anthropic: anthropicProvider,
  gemini: geminiProvider,
};

function resolveProvider() {
  const name = (process.env.AI_PROVIDER || 'gemini').toLowerCase();
  const provider = PROVIDERS[name];
  if (!provider) {
    throw new Error(`Unsupported AI_PROVIDER: "${name}". Expected one of: ${Object.keys(PROVIDERS).join(', ')}`);
  }
  return provider;
}

/**
 * Provider-agnostic structured-output call. Every Vision/styling service in
 * this codebase calls this instead of a vendor SDK directly, so switching
 * AI_PROVIDER between "gemini" and "anthropic" requires no handler changes.
 *
 * @param {{prompt: string, image?: {base64Data: string, mimeType: string}, responseSchema: object, toolName: string, maxTokens?: number}} params
 * @returns {Promise<object>} parsed structured JSON matching responseSchema
 */
export async function generateStructuredContent(params) {
  return resolveProvider().generateStructuredContent(params);
}
