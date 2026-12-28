import type { VercelRequest, VercelResponse } from '@vercel/node';
import chatHandler from '../chat';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method === 'OPTIONS') {
    const origin = typeof req.headers.origin === 'string' ? req.headers.origin : '';
    const allowed = (process.env.ALLOWED_ORIGINS || '')
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);
    const allowedOrigin = origin && (allowed.includes(origin) || allowed.includes('*'))
      ? origin
      : allowed[0] || '*';
    res.setHeader('Access-Control-Allow-Origin', allowedOrigin);
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    res.statusCode = 204;
    res.end();
    return;
  }

  const body = req.body;
  if (body && typeof body === 'object' && !Array.isArray(body)) {
    req.body = {
      ...body,
      history: Array.isArray(body.history) ? body.history : body.conversationHistory,
    };
  }

  req.url = '/api/chat';
  return chatHandler(req, res);
}
