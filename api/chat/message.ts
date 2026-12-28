import type { VercelRequest, VercelResponse } from '@vercel/node';
import { callGrokChat } from '../_lib/grokClient';
import { detectEmergency } from '../_lib/emergencyDetector';
import { detectLanguage } from '../_lib/languageDetector';

interface ChatRequestBody {
  message?: unknown;
  language?: unknown;
  history?: unknown;
  conversationHistory?: unknown;
}

function corsOrigin(req: VercelRequest): string {
  const originHeader = req.headers.origin;
  const origin = Array.isArray(originHeader) ? originHeader[0] : originHeader || '';
  const configured = (process.env.ALLOWED_ORIGINS || '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
  return origin && (configured.includes(origin) || configured.includes('*'))
    ? origin
    : configured[0] || '*';
}

function sendJson(res: VercelResponse, status: number, payload: unknown): void {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify(payload));
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Access-Control-Allow-Origin', corsOrigin(req));
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('X-Content-Type-Options', 'nosniff');

  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.end();
    return;
  }

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST, OPTIONS');
    sendJson(res, 405, { success: false, error: 'Method not allowed.' });
    return;
  }

  const parsedBody = req.body && typeof req.body === 'object'
    ? req.body as ChatRequestBody
    : {};

  try {
    const message = typeof parsedBody.message === 'string'
      ? parsedBody.message.trim()
      : '';
    if (!message) {
      sendJson(res, 400, { success: false, error: 'message must be a non-empty string.' });
      return;
    }

    const explicitLanguage = ['si', 'en', 'ta'].includes(String(parsedBody.language || ''))
      ? parsedBody.language as 'si' | 'en' | 'ta'
      : undefined;
    const language = detectLanguage(message, explicitLanguage);
    const emergencyResult = detectEmergency(message, language);

    if (emergencyResult.isEmergency) {
      sendJson(res, 200, {
        success: true,
        reply: emergencyResult.guidance
          ? emergencyResult.guidance.immediateInstructions.join('\n')
          : 'Please seek immediate emergency assistance.',
        safetyLevel: emergencyResult.level,
        safetyReason: emergencyResult.reason,
        emergency: true,
        emergencyData: emergencyResult.guidance,
        language,
      });
      return;
    }

    const historyValue = Array.isArray(parsedBody.conversationHistory)
      ? parsedBody.conversationHistory
      : Array.isArray(parsedBody.history)
        ? parsedBody.history
        : [];
    const history = historyValue
      .filter((item): item is { role: 'user' | 'assistant'; content: string } =>
        Boolean(item) &&
        typeof item === 'object' &&
        ['user', 'assistant'].includes(String((item as { role?: unknown }).role)) &&
        typeof (item as { content?: unknown }).content === 'string')
      .slice(-8)
      .map((item) => ({ role: item.role, content: item.content.slice(0, 1500) }));

    const result = await callGrokChat({
      userMessage: message,
      history,
      language,
      emergencyResult,
    });

    sendJson(res, 200, {
      success: true,
      reply: result.reply,
      safetyLevel: emergencyResult.level || 1,
      safetyReason: emergencyResult.reason,
      emergency: false,
      sources: [],
      suggestions: [],
      language,
    });
  } catch (error) {
    console.error('[chat-api] Request failed', {
      requestId: req.headers['x-vercel-id'] || undefined,
      errorName: error instanceof Error ? error.name : 'UnknownError',
    });
    sendJson(res, 500, {
      success: false,
      error: 'AI chat service is temporarily unavailable.',
    });
  }
}
