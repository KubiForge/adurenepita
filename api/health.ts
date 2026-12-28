import type { VercelRequest, VercelResponse } from '@vercel/node';

export default function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    res.statusCode = 405;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ success: false, error: 'Method not allowed.' }));
    return;
  }

  const provider = (process.env.AI_PROVIDER || 'grok').trim().toLowerCase();
  const grokConfigured = Boolean(
    process.env.XAI_API_KEY?.trim() || process.env.GROK_API_KEY?.trim()
  );
  const geminiConfigured = Boolean(process.env.GEMINI_API_KEY?.trim());

  res.statusCode = 200;
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify({
    success: true,
    status: 'ok',
    provider,
    providers: {
      grok: grokConfigured,
      gemini: geminiConfigured,
    },
  }));
}
