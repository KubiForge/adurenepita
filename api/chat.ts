import type { IncomingMessage, ServerResponse } from 'http';
import worker from '../worker/src/index';
import { Env } from '../worker/src/types';

interface VercelApiRequest extends IncomingMessage {
  query?: { [key: string]: string | string[] };
  cookies?: { [key: string]: string };
  body?: any;
}

interface VercelApiResponse extends ServerResponse {
  send?: (body: any) => VercelApiResponse;
  json?: (jsonBody: any) => VercelApiResponse;
  status?: (statusCode: number) => VercelApiResponse;
}

async function parseRequestBody(req: VercelApiRequest): Promise<any> {
  if (req.body && typeof req.body === 'object') {
    return req.body;
  }
  if (typeof req.body === 'string') {
    try {
      return JSON.parse(req.body);
    } catch {
      return {};
    }
  }

  return new Promise((resolve) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 50000) {
        raw = '';
        req.destroy();
        resolve({});
      }
    });
    req.on('end', () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        resolve({});
      }
    });
    req.on('error', () => resolve({}));
  });
}

export default async function handler(req: VercelApiRequest, res: VercelApiResponse) {
  // Build web-standard Request for the Cloudflare Worker fetch handler
  const parsedBody = await parseRequestBody(req);
  const host = req.headers.host || 'localhost:3000';
  const protocol = req.headers['x-forwarded-proto'] || 'http';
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
