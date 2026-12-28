import { aiConfig } from '../config/ai.config.js';
import { HttpError } from '../middleware/error.middleware.js';
import { buildSystemPrompt } from '../utils/systemPrompt.js';

function safeProviderMessage(body, apiKey) {
  let message = '';
  try {
    const parsed = JSON.parse(body);
    const providerError = parsed?.error;
    message =
      (typeof providerError === 'string' && providerError) ||
      providerError?.message ||
      parsed?.message ||
      '';
  } catch {
    message = '';
  }

  if (typeof message !== 'string' || !message.trim()) {
    message = body.trim() || 'No error message was provided by xAI.';
  }

  return message
    .replace(/Bearer\s+\S+/gi, 'Bearer [REDACTED]')
    .replace(apiKey ? new RegExp(apiKey.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g') : /$^/, '[REDACTED]')
    .slice(0, 1000);
}

export async function generateGrokReply({ message, conversationHistory, language }) {
  if (aiConfig.apiKeyIssue) {
    throw new HttpError(503, aiConfig.apiKeyIssue.message, aiConfig.apiKeyIssue.code, true);
  }

  let response;
  try {
    response = await fetch(`${aiConfig.baseUrl}/responses`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${aiConfig.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: aiConfig.model,
        instructions: buildSystemPrompt(language),
        input: [
          ...conversationHistory,
          { role: 'user', content: message },
        ],
        max_output_tokens: 1200,
        store: false,
      }),
      signal: AbortSignal.timeout(aiConfig.timeoutMs),
    });
  } catch (error) {
    if (error?.name === 'TimeoutError' || error?.name === 'AbortError') {
      throw new HttpError(504, 'xAI timed out. Please try again.', 'XAI_TIMEOUT', true);
    }
    throw new HttpError(
      502,
      'Could not connect to xAI. Check XAI_BASE_URL and the backend network connection.',
      'XAI_NETWORK_ERROR',
      true
    );
  }

  if (!response.ok) {
    const responseBody = await response.text();
    const providerMessage = safeProviderMessage(responseBody, aiConfig.apiKey);
    console.error(`[xAI] Request failed with status ${response.status}: ${providerMessage}`);
    if (response.status === 429) {
      throw new HttpError(
        503,
        `xAI is rate-limiting requests (HTTP 429): ${providerMessage}`,
        'XAI_RATE_LIMITED',
        true
      );
    }
    const providerErrors = {
      400: {
        code: 'XAI_REQUEST_REJECTED',
        message: `xAI rejected the request (HTTP 400): ${providerMessage}`,
      },
      401: {
        code: 'XAI_AUTH_FAILED',
        message: `xAI rejected the API key (HTTP 401): ${providerMessage}`,
      },
      403: {
        code: 'XAI_ACCESS_DENIED',
        message: `xAI denied access (HTTP 403): ${providerMessage}`,
      },
      404: {
        code: 'XAI_MODEL_NOT_FOUND',
        message: `xAI could not find the requested model (HTTP 404): ${providerMessage}`,
      },
    };
    const providerError = providerErrors[response.status] || {
      code: 'XAI_UPSTREAM_ERROR',
      message: `xAI returned HTTP ${response.status}: ${providerMessage}`,
    };
    throw new HttpError(502, providerError.message, providerError.code, true);
  }

  let result;
  try {
    result = await response.json();
  } catch (error) {
    if (error?.name === 'TimeoutError' || error?.name === 'AbortError') {
      throw new HttpError(504, 'xAI timed out. Please try again.', 'XAI_TIMEOUT', true);
    }
    throw new HttpError(502, 'xAI returned an invalid response.', 'XAI_INVALID_RESPONSE', true);
  }

  const outputText = Array.isArray(result?.output)
    ? result.output
        .flatMap((item) => Array.isArray(item.content) ? item.content : [])
        .filter((item) => item.type === 'output_text' && typeof item.text === 'string')
        .map((item) => item.text)
        .join('')
    : '';
  const reply = typeof result?.output_text === 'string' ? result.output_text : outputText;
  if (typeof reply !== 'string' || !reply.trim()) {
    throw new HttpError(502, 'xAI returned an empty response.', 'XAI_EMPTY_RESPONSE', true);
  }

  return {
    reply: reply.trim(),
    model: typeof result.model === 'string' ? result.model : aiConfig.model,
  };
}
