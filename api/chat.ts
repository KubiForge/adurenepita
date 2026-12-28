import type { VercelRequest, VercelResponse } from '@vercel/node';
import worker from '../worker/src/index';
import { Env } from '../worker/src/types';
import { callGrokChat } from './_lib/grokClient';
import { detectEmergency } from './_lib/emergencyDetector';
import { detectLanguage } from './_lib/languageDetector';

interface ChatRequestBody {
  message?: unknown;
  language?: unknown;
  history?: unknown;
  conversationHistory?: unknown;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method === 'OPTIONS') {
    const origin = typeof req.headers.origin === 'string' ? req.headers.origin : '';
    const configuredOrigins = (process.env.ALLOWED_ORIGINS || '')
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);
    const allowedOrigin = origin && (configuredOrigins.includes(origin) || configuredOrigins.includes('*'))
      ? origin
      : configuredOrigins[0] || '*';

    res.setHeader('Access-Control-Allow-Origin', allowedOrigin);
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    res.statusCode = 204;
    res.end();
    return;
  }

  // Vercel parses JSON request bodies for Node.js functions.
  const parsedBody =
    req.body && typeof req.body === 'object'
      ? req.body as ChatRequestBody
      : {};
  const host = req.headers.host || 'localhost:3000';
  const forwardedProto = req.headers['x-forwarded-proto'];
  const protocol = Array.isArray(forwardedProto) ? forwardedProto[0] : forwardedProto || 'http';
  const url = `${protocol}://${host}${req.url || '/api/chat'}`;

  const requestHeaders = new Headers();
  for (const [key, val] of Object.entries(req.headers)) {
    if (val) {
      if (Array.isArray(val)) {
        val.forEach((v) => requestHeaders.append(key, v));
      } else {
        requestHeaders.set(key, val);
      }
    }
  }

  const hasBody = req.method !== 'GET' && req.method !== 'HEAD';
  const webRequest = new Request(url, {
    method: req.method || 'POST',
    headers: requestHeaders,
    body: hasBody ? JSON.stringify(parsedBody) : undefined,
  });

  const env: Env = {
    GEMINI_API_KEY: process.env.GEMINI_API_KEY || '',
    GEMINI_MODEL: process.env.GEMINI_MODEL || 'gemini-1.5-flash',
    ALLOWED_ORIGINS: process.env.ALLOWED_ORIGINS || 'https://kubiforge.github.io,http://localhost:3000,http://localhost:5173,http://127.0.0.1:3000,http://127.0.0.1:5173',
  };

  const provider = (process.env.AI_PROVIDER || '').trim().toLowerCase();
  const useGrok =
    (provider === 'grok' || provider === 'xai' ||
      (provider !== 'gemini' && !process.env.GEMINI_API_KEY?.trim() && Boolean(process.env.XAI_API_KEY?.trim()))) &&
    Boolean(process.env.XAI_API_KEY?.trim());
  if (useGrok && !provider) {
    process.env.AI_PROVIDER = 'grok';
  }
  if (useGrok) {
    const message = typeof parsedBody?.message === 'string' ? parsedBody.message.trim() : '';
    if (!message) {
      res.statusCode = 400;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ success: false, error: 'message must be a non-empty string.' }));
      return;
    }

    const explicitLanguage = ['si', 'en', 'ta'].includes(String(parsedBody.language || ''))
      ? parsedBody.language as 'si' | 'en' | 'ta'
      : undefined;
    const language = detectLanguage(message, explicitLanguage);
    const emergencyResult = detectEmergency(message, language);
    if (emergencyResult.isEmergency) {
      const webResponse = await worker.fetch(webRequest, env);
      webResponse.headers.forEach((val, key) => res.setHeader(key, val));
      res.statusCode = webResponse.status;
      res.end(await webResponse.text());
      return;
    }

    const history = Array.isArray(parsedBody.conversationHistory)
      ? parsedBody.conversationHistory
      : Array.isArray(parsedBody.history)
        ? parsedBody.history
        : [];
    const result = await callGrokChat({
      userMessage: message,
      history: history
        .filter((item: any) => item && ['user', 'assistant'].includes(item.role) && typeof item.content === 'string')
        .slice(-8),
      language,
      emergencyResult,
    });

    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({
      success: true,
      reply: result.reply,
      safetyLevel: emergencyResult.level || 1,
      safetyReason: emergencyResult.reason,
      emergency: false,
      sources: [],
      suggestions: [],
      language,
    }));
    return;
  }

  const webResponse = await worker.fetch(webRequest, env);

  // Set response headers
  webResponse.headers.forEach((val, key) => {
    res.setHeader(key, val);
  });

  if (typeof res.status === 'function') {
    res.status(webResponse.status);
  }
  res.statusCode = webResponse.status;

  const responseText = await webResponse.text();
  res.end(responseText);
}
