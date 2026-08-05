import { ApiError, GoogleGenAI } from '@google/genai';

// Fallback chain, tried in order. process.env.GEMINI_MODEL stays first (still
// the configurable primary), followed by models verified live against this
// project's actual API key/account as of writing. NOTE: gemini-2.5-flash and
// gemini-1.5-flash — both commonly suggested — are NOT in this chain despite
// being the obvious-sounding choices: live probes against this account
// return 404 "no longer available to new users" (2.5-flash) and 404 "not
// found for API version v1beta" (1.5-flash) for both, unconditionally, no
// matter the quota state — including them would just be dead weight that
// always fails and wastes a retry. gemini-2.0-flash currently 429s (free-tier
// quota, not deprecation) but is kept as a last resort since that's exactly
// the transient condition this fallback exists to route around once it
// resets.
const MODEL_CHAIN = Array.from(
  new Set(
    [process.env.GEMINI_MODEL, 'gemini-flash-latest', 'gemini-flash-lite-latest', 'gemini-2.0-flash'].filter(Boolean)
  )
);

// Status codes worth falling through to the next model for: 429 (quota
// exhausted), 404 (model deprecated/unknown for this account), 503 (model
// temporarily overloaded). Anything else (e.g. 400 invalid argument) is a
// real request bug that trying a different model won't fix.
const RETRYABLE_STATUS_CODES = new Set([429, 404, 503]);

let client;
function getClient() {
  if (!client) {
    if (!process.env.GEMINI_API_KEY) {
      throw new Error('GEMINI_API_KEY is not configured');
    }
    client = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  }
  return client;
}

/**
 * Gemini implementation of the provider-agnostic structured-output call —
 * forces a schema-conformant JSON response via responseJsonSchema (accepts
 * the same standard JSON Schema shape used for Anthropic's tool_schema, so
 * callers don't need a provider-specific schema). Walks MODEL_CHAIN in
 * order, falling through to the next model on a retryable API error (quota
 * exhausted, model deprecated/unavailable) so one model's outage doesn't
 * take down every AI-calling endpoint.
 *
 * @param {{prompt: string, image?: {base64Data: string, mimeType: string}, responseSchema: object, maxTokens?: number}} params
 * @returns {Promise<object>}
 */
export async function generateStructuredContent({ prompt, image, responseSchema, maxTokens = 1024 }) {
  const ai = getClient();

  const parts = [];
  if (image) {
    parts.push({ inlineData: { data: image.base64Data, mimeType: image.mimeType } });
  }
  parts.push({ text: prompt });

  let lastError;
  for (const model of MODEL_CHAIN) {
    try {
      const response = await ai.models.generateContent({
        model,
        contents: [{ role: 'user', parts }],
        config: {
          responseMimeType: 'application/json',
          responseJsonSchema: responseSchema,
          maxOutputTokens: maxTokens,
          // gemini-flash-latest rejects thinkingBudget: 0 outright (400 INVALID_ARGUMENT);
          // a small positive budget is the lowest value it accepts.
          thinkingConfig: { thinkingBudget: 128 },
        },
      });

      const text = response.text;
      if (!text) {
        throw new Error('Gemini did not return a structured response');
      }

      try {
        return JSON.parse(text);
      } catch {
        throw new Error('Gemini returned a response that was not valid JSON');
      }
    } catch (err) {
      lastError = err;
      const isRetryable = err instanceof ApiError && RETRYABLE_STATUS_CODES.has(err.status);
      if (!isRetryable || model === MODEL_CHAIN[MODEL_CHAIN.length - 1]) {
        throw err;
      }
      console.warn(`[Gemini] Model "${model}" failed (status ${err.status}), falling back to next model in chain:`, err.message);
    }
  }

  // Unreachable (MODEL_CHAIN is always non-empty and the loop above always
  // either returns or throws), but keeps the function's return type honest.
  throw lastError;
}
