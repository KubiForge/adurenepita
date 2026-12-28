import { HttpError } from '../middleware/error.middleware.js';
import { generateGrokReply } from '../services/grok.service.js';

const MAX_MESSAGE_LENGTH = 2_000;
const MAX_HISTORY_MESSAGES = 20;
const MAX_HISTORY_LENGTH = 12_000;
const SUPPORTED_LANGUAGES = new Set(['auto', 'en', 'si', 'ta']);

function validateChatRequest(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new HttpError(400, 'A JSON request body is required.');
  }

  if (typeof body.message !== 'string' || !body.message.trim()) {
    throw new HttpError(400, 'message must be a non-empty string.');
  }
  if (body.message.length > MAX_MESSAGE_LENGTH) {
    throw new HttpError(400, `message must be ${MAX_MESSAGE_LENGTH} characters or fewer.`);
  }

  const language = body.language ?? 'auto';
  if (typeof language !== 'string' || !SUPPORTED_LANGUAGES.has(language)) {
    throw new HttpError(400, 'language must be auto, en, si, or ta.');
  }

  const history = body.conversationHistory ?? [];
  if (!Array.isArray(history) || history.length > MAX_HISTORY_MESSAGES) {
    throw new HttpError(400, `conversationHistory must contain at most ${MAX_HISTORY_MESSAGES} messages.`);
  }

  let totalHistoryLength = 0;
  const conversationHistory = history.map((entry) => {
    if (
      !entry ||
      typeof entry !== 'object' ||
      !['user', 'assistant'].includes(entry.role) ||
      typeof entry.content !== 'string' ||
      !entry.content.trim()
    ) {
      throw new HttpError(400, 'Each history item must have a user or assistant role and non-empty content.');
    }
    totalHistoryLength += entry.content.length;
    if (totalHistoryLength > MAX_HISTORY_LENGTH) {
      throw new HttpError(400, 'conversationHistory is too long.');
    }
    return { role: entry.role, content: entry.content.slice(0, MAX_MESSAGE_LENGTH) };
  });

  return {
    message: body.message.trim(),
    conversationHistory,
    language,
  };
}

export async function postChatMessage(request, response, next) {
  try {
    const input = validateChatRequest(request.body);
    const result = await generateGrokReply(input);
    return response.json({ success: true, ...result });
  } catch (error) {
    return next(error);
  }
}

export function resetChat(_request, response) {
  return response.json({ success: true });
}

export { validateChatRequest };
