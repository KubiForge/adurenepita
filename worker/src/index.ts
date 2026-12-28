/**
 * Beyond the Darkness – AASHI AI Recovery Assistant
 * Cloudflare Worker API Gateway (Free Tier)
 *
 * Request Flow:
 * React Frontend (GitHub Pages) -> Cloudflare Worker -> Gemini API -> React Frontend
 */

import { Env, ChatRequestPayload, ChatResponsePayload, ChatQuickAction } from './types';
import { detectLanguage } from './language';
import { checkRateLimit } from './rateLimiter';
import { detectEmergency } from './emergency';
import { callGeminiChat } from './gemini';
import { retrieveKnowledge, findNearbySupportCenters } from './knowledge';

const DEFAULT_ALLOWED_ORIGINS = [
  'https://kubiforge.github.io',
  'http://localhost:3000',
  'http://localhost:5173',
  'http://127.0.0.1:3000',
  'http://127.0.0.1:5173',
];

function getAllowedOrigins(env: Env): string[] {
  const configured = env.ALLOWED_ORIGINS
    ? env.ALLOWED_ORIGINS.split(',').map((o) => o.trim()).filter(Boolean)
    : [];
  return Array.from(new Set([...DEFAULT_ALLOWED_ORIGINS, ...configured]));
}

function getCorsHeaders(request: Request, env: Env): HeadersInit {
  const origin = request.headers.get('Origin');
  const allowedOrigins = getAllowedOrigins(env);

  let allowOrigin = '';
  if (origin && (allowedOrigins.includes(origin) || allowedOrigins.includes('*'))) {
    allowOrigin = origin;
  } else if (!origin) {
    allowOrigin = '*';
  }

  return {
    'Access-Control-Allow-Origin': allowOrigin || allowedOrigins[0],
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Max-Age': '86400',
    'Vary': 'Origin',
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
  };
}

function jsonResponse(data: any, status: number = 200, headers: HeadersInit = {}): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json',
      ...headers,
    },
  });
}

export default {
  async fetch(request: Request, env: Env, ctx?: ExecutionContext): Promise<Response> {
    const corsHeaders = getCorsHeaders(request, env);
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, '') || '/';

    // 1. Handle CORS Preflight (OPTIONS)
    if (request.method === 'OPTIONS') {
      return new Response(null, {
        status: 204,
        headers: corsHeaders,
      });
    }

    // 2. Health Check Endpoint (GET /health or GET /api/health)
    if (request.method === 'GET' && (path === '/health' || path === '/api/health')) {
      return jsonResponse(
        {
          status: 'ok',
          service: 'aashi-api-gateway',
          organization: 'Beyond the Darkness',
          aiProvider: 'google-gemini',
          model: env.GEMINI_MODEL || 'gemini-1.5-flash',
          hasApiKeyConfigured: Boolean(env.GEMINI_API_KEY && env.GEMINI_API_KEY.trim().length > 0),
          timestamp: new Date().toISOString(),
        },
        200,
        corsHeaders
      );
    }

    // 3. Chat Endpoint (POST /api/chat)
    if (path === '/api/chat') {
      if (request.method !== 'POST') {
        return jsonResponse(
          {
            success: false,
            error: 'Method not allowed. Only POST requests are accepted.',
          },
          405,
          corsHeaders
        );
      }

      // 3A. Request Size Limit Check (< 50KB)
      const contentLength = parseInt(request.headers.get('content-length') || '0', 10);
      if (contentLength > 50000) {
        return jsonResponse(
          {
            success: false,
            error: 'Payload too large. Request body must be under 50KB.',
          },
          413,
          corsHeaders
        );
      }

      // 3B. IP-Based Rate Limiting Check
      const clientIp =
        request.headers.get('cf-connecting-ip') ||
        request.headers.get('x-forwarded-for')?.split(',')[0].trim() ||
        '127.0.0.1';

      const rateCheck = checkRateLimit(clientIp);
      if (!rateCheck.allowed) {
        return jsonResponse(
          {
            success: false,
            error: `Too many requests. Please wait ${rateCheck.resetSeconds} seconds before sending another message.`,
            retryAfter: rateCheck.resetSeconds,
          },
          429,
          {
            ...corsHeaders,
            'Retry-After': String(rateCheck.resetSeconds),
          }
        );
      }

      // 3C. Parse and Validate Request Body
      let body: ChatRequestPayload;
      try {
        body = await request.json();
      } catch {
        return jsonResponse(
          {
            success: false,
            error: 'Invalid JSON request payload.',
          },
          400,
          corsHeaders
        );
      }

      const rawMessage = body?.message;
      if (!rawMessage || typeof rawMessage !== 'string' || !rawMessage.trim()) {
        return jsonResponse(
          {
            success: false,
            error: 'Invalid request: "message" is required and must be a non-empty string.',
          },
          400,
          corsHeaders
        );
      }

      const userMessage = rawMessage.trim().slice(0, 2000);
      const conversationHistory = Array.isArray(body.history)
        ? body.history
        : Array.isArray(body.conversationHistory)
          ? body.conversationHistory
          : [];
      const explicitLanguage = body.language;
      const userLocation = body.userLocation;

      // 3D. Language Detection
      const language = detectLanguage(userMessage, explicitLanguage);

      // -----------------------------------------------------------------------
      // 3E. CRITICAL DETERMINISTIC EMERGENCY DETECTION LAYER
      // Runs BEFORE sending to Gemini API.
      // If an emergency is detected, it immediately bypasses Gemini.
      // -----------------------------------------------------------------------
      const emergencyResult = detectEmergency(userMessage, language);

      if (emergencyResult.isEmergency && emergencyResult.guidance) {
        const g = emergencyResult.guidance;
        const emergencySuggestions: ChatQuickAction[] = [
          {
            label:
              language === 'si'
                ? '🚨 1990 සුවසැරිය අමතන්න'
                : language === 'ta'
                ? '🚨 1990 அவசர ஊர்தி'
                : '🚨 CALL 1990 NOW',
            action: 'call',
            payload: '1990',
          },
          {
            label:
              language === 'si'
                ? '📞 1927 NDDCB උපදේශනය'
                : language === 'ta'
                ? '📞 1927 NDDCB உதவி'
                : '📞 1927 NDDCB Helpline',
            action: 'call',
            payload: '1927',
          },
          {
            label:
              language === 'si'
                ? '📞 1333 මානසික සහනය'
                : language === 'ta'
                ? '📞 1333 நெருக்கடி உதவி'
                : '📞 1333 Crisis Support',
            action: 'call',
            payload: '1333',
          },
        ];

        let emergencyReplyText = '';
        if (language === 'si') {
          emergencyReplyText = `🚨 **${g.title}**\n\nAI පිළිතුරු ලැබෙන තෙක් බලා නොසිටින්න. වහාම 1990 (සුවසැරිය නොමිලේ ගිලන්රථ සේවය) අමතන්න.\n\n${g.immediateInstructions.map((i) => `• ${i}`).join('\n')}\n\n**නොකළ යුතු දෑ:**\n${g.doNotInstructions.map((d) => `• ${d}`).join('\n')}`;
        } else if (language === 'ta') {
          emergencyReplyText = `🚨 **${g.title}**\n\nAI பதிலுக்காகக் காத்திருக்காமல், உடனே 1990 (சுவசரிய இலவச அவசர ஊர்தி) ஐ அழைக்கவும்.\n\n${g.immediateInstructions.map((i) => `• ${i}`).join('\n')}\n\n**செய்யக்கூடாதவை:**\n${g.doNotInstructions.map((d) => `• ${d}`).join('\n')}`;
        } else {
          emergencyReplyText = `🚨 **${g.title}**\n\nDO NOT wait for an AI response. Call 1990 (Suwaseriya Free National Ambulance) immediately.\n\n${g.immediateInstructions.map((i) => `• ${i}`).join('\n')}\n\n**IMPORTANT DO NOTs:**\n${g.doNotInstructions.map((d) => `• ${d}`).join('\n')}`;
        }

        const emergencyPayload: ChatResponsePayload = {
          success: true,
          reply: emergencyReplyText,
          emergency: true,
          safetyLevel: emergencyResult.level,
          safetyReason: emergencyResult.reason,
          emergencyData: g,
          suggestions: emergencySuggestions,
          sources: [
            {
              id: 'suwaseriya-1990',
              title: '1990 Suwaseriya National Ambulance Service',
              organization: 'Ministry of Health Sri Lanka',
              url: 'https://1990.lk',
              snippet: 'Free Pre-Hospital Emergency Medical Care across Sri Lanka - Toll Free: 1990',
            },
          ],
          language,
        };

        return jsonResponse(emergencyPayload, 200, corsHeaders);
      }

      // -----------------------------------------------------------------------
      // 3F. Normal Non-Emergency Flow -> Call Gemini API with Grounded Context
      // -----------------------------------------------------------------------
      try {
        const { sources } = retrieveKnowledge(userMessage);

        let nearbyCenters = undefined;
        if (
          userLocation?.latitude != null ||
          /nearby|center|centre|hospital|rehab|ළඟම|රෝහල|ප්‍රතිකාර|மையம்/i.test(userMessage)
        ) {
          nearbyCenters = findNearbySupportCenters(
            userLocation?.latitude,
            userLocation?.longitude,
            userMessage,
            3
          );
        }

        const geminiResult = await callGeminiChat(env, {
          userMessage,
          history: conversationHistory,
          language,
          emergencyResult,
        });

        const suggestions: ChatQuickAction[] = [
          {
            label:
              language === 'si'
                ? '📍 ළඟම ප්‍රතිකාර මධ්‍යස්ථාන'
                : language === 'ta'
                ? '📍 அருகிலுள்ள மையங்கள்'
                : '📍 Find Nearby Centers',
            action: 'location',
          },
          {
            label:
              language === 'si'
                ? '💊 මත්ද්‍රව්‍ය අවදානම්'
                : language === 'ta'
                ? '💊 போதைப்பொருள் தகவல்கள்'
                : '💊 Substance Risks',
            action: 'chat',
            payload: language === 'si' ? 'මත්ද්‍රව්‍ය භාවිතයේ ප්‍රධාන සෞඛ්‍ය අවදානම් මොනවාද?' : 'What are the primary health risks of substance use?',
          },
          {
            label:
              language === 'si'
                ? '🚨 හදිසි ආධාර (1990)'
                : language === 'ta'
                ? '🚨 அவசர உதவி (1990)'
                : '🚨 Emergency Help (1990)',
            action: 'call',
            payload: '1990',
          },
        ];

        const responsePayload: ChatResponsePayload = {
          success: true,
          reply: geminiResult.reply,
          safetyLevel: emergencyResult.level || 1,
          safetyReason: emergencyResult.reason,
          emergency: false,
          sources: sources.slice(0, 4),
          suggestions,
          nearbyCenters,
          language,
        };

        return jsonResponse(responsePayload, 200, corsHeaders);
      } catch (err: any) {
        console.error('[WorkerException] Unhandled error in chat handler:', err?.message || err);

        return jsonResponse(
          {
            success: false,
            error: 'An unexpected error occurred while processing your request. Please try again.',
          },
          500,
          corsHeaders
        );
      }
    }

    // 4. Fallback for any unknown route
    return jsonResponse(
      {
        success: false,
        error: 'Not found. Available endpoints: GET /api/health, POST /api/chat',
      },
      404,
      corsHeaders
    );
  },
};
