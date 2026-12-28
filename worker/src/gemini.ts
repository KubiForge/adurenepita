import { buildAashiSystemPrompt } from './prompt';
import { retrieveKnowledge } from './knowledge';
import { EmergencyDetectionResult } from './emergency';
import { Env, ChatMessagePayload } from './types';

export interface GeminiCallResult {
  reply: string;
  modelUsed: string;
  fallbackUsed: boolean;
  error?: string;
  isRateLimited?: boolean;
}

const DEFAULT_GEMINI_MODEL = 'gemini-1.5-flash';
const REQUEST_TIMEOUT_MS = 25000;

export async function callGeminiChat(
  env: Env,
  params: {
    userMessage: string;
    history: ChatMessagePayload[];
    language: 'si' | 'en' | 'ta';
    emergencyResult: EmergencyDetectionResult;
  }
): Promise<GeminiCallResult> {
  const { userMessage, history, language, emergencyResult } = params;
  const apiKey = env.GEMINI_API_KEY?.trim();
  const rawModel = (env.GEMINI_MODEL || DEFAULT_GEMINI_MODEL).trim();
  const model = rawModel === 'gemini-flash-latest' ? 'gemini-1.5-flash' : rawModel;

  const { groundingText } = retrieveKnowledge(userMessage);

  // If GEMINI_API_KEY secret is not configured in Cloudflare Worker
  if (!apiKey) {
    console.warn('[GeminiWorker] GEMINI_API_KEY secret is not set. Utilizing grounded safety engine.');
    return {
      reply: generateGroundedFallbackResponse(userMessage, language, emergencyResult),
      modelUsed: 'grounded-safety-fallback',
      fallbackUsed: true,
      error: 'GEMINI_API_KEY not configured in worker secrets',
    };
  }

  const systemPrompt = buildAashiSystemPrompt(language, groundingText);

  // Map conversation history to official Gemini format
  const contents = [
    ...history.slice(-8).map((h) => ({
      role: h.role === 'user' ? 'user' : 'model',
      parts: [{ text: h.content.slice(0, 1500) }],
    })),
    {
      role: 'user',
      parts: [{ text: userMessage.slice(0, 2000) }],
    },
  ];

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        system_instruction: {
          parts: [{ text: systemPrompt }],
        },
        contents,
        generationConfig: {
          temperature: 0.3,
          maxOutputTokens: 1000,
        },
      }),
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      const is429 = response.status === 429;
      let errorMsg = `HTTP ${response.status}`;
      try {
        const errorJson: any = await response.json();
        errorMsg = errorJson?.error?.message || response.statusText;
      } catch {}

      console.warn(`[GeminiWorker] Gemini API responded with status ${response.status}: ${errorMsg}`);

      return {
        reply: is429
          ? getRateLimitMessage(language)
          : generateGroundedFallbackResponse(userMessage, language, emergencyResult),
        modelUsed: model,
        fallbackUsed: true,
        error: errorMsg,
        isRateLimited: is429,
      };
    }

    const data: any = await response.json();
    const reply = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();

    if (!reply) {
      throw new Error('Empty response from Gemini Generative Language API');
    }

    return {
      reply,
      modelUsed: model,
      fallbackUsed: false,
    };
  } catch (err: any) {
    clearTimeout(timeoutId);
    const isTimeout = err?.name === 'AbortError';
    console.warn(`[GeminiWorker] Exception calling Gemini: ${err?.message || err}. Using grounded fallback.`);

    return {
      reply: generateGroundedFallbackResponse(userMessage, language, emergencyResult),
      modelUsed: model,
      fallbackUsed: true,
      error: isTimeout ? 'Request timed out' : 'Service unreachable',
    };
  }
}

function getRateLimitMessage(lang: 'si' | 'en' | 'ta'): string {
  if (lang === 'si') {
    return 'ක්ෂණිකව විශාල ඉල්ලීම් ප්‍රමාණයක් ලැබී ඇති බැවින් පිළිතුරු දීම තාවකාලිකව සීමා වී ඇත. කරුණාකර මොහොතකින් නැවත උත්සාහ කරන්න. හදිසි වෛද්‍ය සහය සඳහා 1990 (සුවසැරිය) හෝ 1927 (NDDCB උපදේශන සේවය) අමතන්න.';
  }
  if (lang === 'ta') {
    return 'அதிக கோரிக்கைகள் காரணமாக தற்காலிக தாமதம் ஏற்பட்டுள்ளது. சிறிது நேரத்தில் மீண்டும் முயற்சிக்கவும். அவசர உதவிக்கு 1990 அல்லது 1927 ஐ அழைக்கவும்.';
  }
  return 'A high volume of requests is currently being processed. Please wait a brief moment before sending another message. In an emergency, please call 1990 (Suwaseriya Ambulance) or 1927 (NDDCB Drug Helpline) immediately.';
}

export function generateGroundedFallbackResponse(
  query: string,
  lang: 'si' | 'en' | 'ta',
  emergency: EmergencyDetectionResult
): string {
  // If emergency is present
  if (emergency.isEmergency && emergency.guidance) {
    const g = emergency.guidance;
    const instructions = g.immediateInstructions.join('\n');
    const doNots =
      g.doNotInstructions.length > 0
        ? `\n\nනොකළ යුතු දෑ:\n${g.doNotInstructions.join('\n')}`
        : '';

    if (lang === 'si') {
      return `⚠️ **${g.title}**\n\nවහාම ක්‍රියාත්මක වන්න:\n${instructions}${doNots}\n\n📞 **සුවසැරිය නොමිලේ ගිලන්රථය:** ${g.emergencyNumber}\n📞 **NDDCB උපදේශන සේවය:** ${g.nddcbNumber}\n📞 **මානසික සහන සේවය (CCC):** ${g.crisisNumber}\n\nකරුණාකර දැන්ම වෛද්‍ය සහය ලබාගන්න!`;
    } else if (lang === 'ta') {
      return `⚠️ **${g.title}**\n\nஉடனடியாகச் செயல்படவும்:\n${instructions}\n\n📞 **அவசர ஊர்தி:** ${g.emergencyNumber}\n📞 **ஆலோசனை உதவி:** ${g.nddcbNumber}\n📞 **நெருக்கடி உதவி:** ${g.crisisNumber}\n\nமருத்துவ உதவியைத் தாமதிக்க வேண்டாம்!`;
    } else {
      return `⚠️ **${g.title}**\n\nTAKE IMMEDIATE ACTION:\n${instructions}\n\n📞 **Suwaseriya Emergency Ambulance:** ${g.emergencyNumber}\n📞 **NDDCB Drug Helpline:** ${g.nddcbNumber}\n📞 **CCC Crisis Support:** ${g.crisisNumber}\n\nPlease prioritize emergency medical assistance immediately!`;
    }
  }

  // Check for off-topic query
  const lower = query.toLowerCase();
  const isOffTopic =
    /\b(code|program|python|javascript|typescript|java|c\+\+|html|css|sql|math|homework|derivative|integral|football|cricket|movie|song|actor|recipe)\b/i.test(
      lower
    );

  if (isOffTopic) {
    if (lang === 'si') {
      return 'මම AASHI, Beyond the Darkness හි නිල පුනරුත්ථාපන හා සහන සහායකයා. මත්ද්‍රව්‍ය පිළිබඳ දැනුවත්භාවය, ඇබ්බැහිවීම්, පුනරුත්ථාපන මධ්‍යස්ථාන, උපදේශනය සහ සුවවීමේ මඟපෙන්වීම් සම්බන්ධව මට ඔබට උදව් කළ හැකිය. මෙම විෂයයන් තුළ ඔබට අවශ්‍ය උපකාරයක් තිබේද?';
    } else if (lang === 'ta') {
      return 'நான் AASHI, Beyond the Darkness மீட்பு உதவியாளர். போதைப்பொருள் விழிப்புணர்வு, அடிமையாதல், மறுவாழ்வு மையங்கள், ஆலோசனை மற்றும் மீட்பு ஆதரவு ஆகியவற்றில் மட்டுமே என்னால் உதவ முடியும். இந்தப் பிரிவுகளில் நான் உங்களுக்கு உதவ முடியுமா?';
    } else {
      return 'I’m AASHI, the Beyond the Darkness recovery assistant. I can help with drug awareness, substance-related concerns, addiction recovery, rehabilitation, counselling, and related support. Is there something in these areas I can help you with?';
    }
  }

  // General grounded recovery reply
  if (lang === 'si') {
    return `ආයුබෝවන්. මම AASHI, Beyond the Darkness හි නිල සුවතා සහ සහන සහායකයා.\n\nමත්ද්‍රව්‍ය භාවිතය, ඇබ්බැහිවීම්, ප්‍රතිකාර හා පුනරුත්ථාපන මධ්‍යස්ථාන හෝ හදිසි අනතුරු සම්බන්ධව මගෙන් විමසන්න. මම කිසිදු විනිශ්චයකින් තොරව ඔබට මඟපෙන්වීමට සූදානම්.\n\nහදිසි වෛද්‍ය ආධාර සඳහා 1990 (සුවසැරිය) අමතන්න.`;
  } else if (lang === 'ta') {
    return `வணக்கம். நான் AASHI, Beyond the Darkness இன் மீட்பு உதவியாளர்.\n\nபோதைப்பொருள் விழிப்புணர்வு, அடிமையாதல், மறுவாழ்வு மையங்கள் மற்றும் ஆலோசனை சேவைகள் குறித்து என்னிடம் கேட்கலாம்.`;
  } else {
    return `Hello. I am AASHI, the official recovery companion of Beyond the Darkness.\n\nYou can ask about substance pharmacology, addiction risks, evidence-based recovery pathways, or finding certified support centres in Sri Lanka. How can I help you today?`;
  }
}
