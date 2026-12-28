import {
  SafetyLevel,
  SourceCitation,
  ChatMessage,
  EmergencyGuidance,
  NearbySupportResult,
  ChatQuickAction,
  ChatResponsePayload,
} from '../types/chat';
import { SUPPORT_CENTERS_DATA } from '../data/sriLankaData';
import { getRelevantSupportContacts } from '../data/aiSupportContacts';
import { detectEmergency, EmergencyDetectionResult } from './emergencyDetector';
import { API_CONFIG } from '../config/api';

export interface AIResponseResult {
  content: string;
  safetyLevel: SafetyLevel;
  safetyReason?: string;
  emergency?: boolean;
  emergencyData?: EmergencyGuidance;
  sources: SourceCitation[];
  suggestedQuickActions?: ChatQuickAction[];
  nearbyCenters?: NearbySupportResult[];
  supportContacts?: import('../types/chat').SupportContact[];
  language?: 'si' | 'en' | 'ta';
}

export interface SendMessageParams {
  message: string;
  conversationHistory?: ChatMessage[];
  language?: 'si' | 'en' | 'ta';
  userLocation?: { latitude: number; longitude: number };
}

export function getChatErrorMessage(error: unknown, language: 'si' | 'en' | 'ta'): string {
  const isTimeout =
    error instanceof Error && (error.name === 'AbortError' || error.name === 'TimeoutError');
  const reason = isTimeout
    ? 'The request timed out.'
    : error instanceof Error && error.message.trim()
      ? error.message.trim()
      : 'Please try again shortly.';

  if (language === 'si') {
    return `AI සේවාවට සම්බන්ධ විය නොහැකි විය: ${reason} සම්බන්ධතාව පරීක්ෂා කර නැවත උත්සාහ කරන්න.`;
  }
  if (language === 'ta') {
    return `AI சேவையை அணுக முடியவில்லை: ${reason} இணைப்பைச் சரிபார்த்து மீண்டும் முயற்சிக்கவும்.`;
  }
  return `Could not reach the AI service: ${reason} Check the connection and retry.`;
}

class AIService {
  /**
   * Request user geolocation with explicit consent handling
   */
  async requestUserLocation(): Promise<{ latitude: number; longitude: number } | null> {
    if (typeof window === 'undefined' || !navigator.geolocation) {
      return null;
    }

    return new Promise((resolve) => {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          resolve({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
          });
        },
        (error) => {
          console.warn('[AIService] Geolocation error or denied:', error.message);
          resolve(null);
        },
        { timeout: 10000, enableHighAccuracy: false }
      );
    });
  }

  /**
   * Primary entry point.
   * Emergencies use the local safety override; other messages are sent to the backend.
   */
  async sendMessage(params: SendMessageParams): Promise<AIResponseResult> {
    const { message, conversationHistory = [], language = 'en', userLocation } = params;

    // 1. DETERMINISTIC EMERGENCY CHECK FIRST
    const emergencyCheck = detectEmergency(message, language);
    if (emergencyCheck.isEmergency) {
      // Immediate emergency override: bypass network call entirely
      return this.buildEmergencyResponse(emergencyCheck, language);
    }

    // 2. Send non-emergency messages to the server-side Grok API.
    const baseApi = API_CONFIG.aiApiUrl ? API_CONFIG.aiApiUrl.replace(/\/+$/, '') : '';
    const chatEndpoint = `${baseApi}/api/chat/message`;
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), API_CONFIG.timeoutMs);

    try {
      const response = await fetch(chatEndpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          message,
          conversationHistory: conversationHistory.slice(-20).map((m) => ({
            role: m.sender === 'user' ? 'user' : 'assistant',
            content: m.content,
          })),
          language,
        }),
        signal: controller.signal,
      });

      let data: ChatResponsePayload;
      try {
        data = await response.json();
      } catch {
        throw new Error('The chat service returned an invalid response.');
      }

      if (!response.ok || !data.success) {
        throw new Error(data.error || 'The chat service could not complete your request.');
      }
      if (typeof data.reply !== 'string' || !data.reply.trim()) {
        throw new Error('The chat service returned an empty response.');
      }

      return {
        content: data.reply,
        safetyLevel: data.safetyLevel || 1,
        safetyReason: data.safetyReason,
        emergency: data.emergency,
        emergencyData: data.emergencyData,
        sources: data.sources || [],
        suggestedQuickActions: data.suggestions || [
          { label: 'Preserve evidence', action: 'chat', payload: 'What digital evidence should I preserve safely?' },
          { label: 'Secure my account', action: 'chat', payload: 'How can I secure my online accounts?' },
        ],
        nearbyCenters: userLocation ? this.findNearbySupportCenters(userLocation) : data.nearbyCenters,
        supportContacts: getRelevantSupportContacts(message),
        language: data.language || language,
      };
    } finally {
      window.clearTimeout(timeoutId);
    }
  }

  /**
   * Deterministic client-side safety classification
   */
  classifySafetyLevel(text: string): { level: SafetyLevel; reason?: string } {
    const result = detectEmergency(text);
    return {
      level: result.level,
      reason: result.reason,
    };
  }

  /**
   * Builds an immediate emergency response without contacting the LLM
   */
  buildEmergencyResponse(
    emergencyCheck: EmergencyDetectionResult,
    language: 'si' | 'en' | 'ta'
  ): AIResponseResult {
    const g = emergencyCheck.guidance;

    let emergencyReply = '';
    if (language === 'si') {
      emergencyReply = `🚨 **${g?.title || 'හදිසි අනතුරු ඇඟවීමයි: ඔබේ මිතුරාට/රෝගියාට ක්ෂණික වෛද්‍ය ප්‍රතිකාර අවශ්‍යයි!'}**\n\nAI පිළිතුරු ලැබෙන තෙක් බලා නොසිටින්න. වහාම 1990 (සුවසැරිය නොමිලේ ගිලන්රථ සේවය) අමතන්න.\n\n${(g?.immediateInstructions || [
        'රෝගියා සමඟම රැඳී සිටින්න. ඔවුන් තනි කර දමා නොයන්න.',
        'රෝගියා සාමාන්‍ය ලෙස හුස්ම ගන්නවාදැයි පරීක්ෂා කරන්න. හුස්ම ගැනීම අපහසු නම් 1990 උපදෙස් පිළිපදින්න.',
        'රෝගියා සිහිසුන්ව හුස්ම ගන්නේ නම්, සිරුර පැත්තකට හරවා Recovery Position තබන්න.',
      ]).map((i) => `• ${i}`).join('\n')}\n\n**නොකළ යුතු දෑ:**\n${(g?.doNotInstructions || [
        'කිසි විටෙකත් වතුර, කිරි, තේ, කෝපි හෝ කිසිදු ඖෂධයක් ලබා නොදෙන්න.',
        'කෘත්‍රිමව වමනය කරවීමට කිසිසේත්ම උත්සාහ නොකරන්න.',
      ]).map((d) => `• ${d}`).join('\n')}`;
    } else if (language === 'ta') {
      emergencyReply = `🚨 **${g?.title || 'அவசர மருத்துவ எச்சரிக்கை!'}**\n\nAI பதிலுக்காகக் காத்திருக்காமல், உடனே 1990 (சுவசரிய இலவச அவசர ஊர்தி) ஐ அழைக்கவும்.\n\n${(g?.immediateInstructions || [
        'பாதிக்கப்பட்ட நபருடன் பாதுகாப்பாக இருங்கள்; அவரைத் தனியாக விட்டுவிடாதீர்கள்.',
        'அவர் சாதாரணமாகச் சுவாசிக்கிறாரா எனப் பார்க்கவும். சுவாசம் தடைப்பட்டால் 1990 அதிகாரியின் வழிகாட்டல்களை உடனே பின்பற்றவும்.',
        'மயக்கத்தில் இருந்தால் அவரைப் பக்கவாட்டில் படுக்க வைக்கவும் (Recovery Position).',
      ]).map((i) => `• ${i}`).join('\n')}\n\n**செய்யக்கூடாதவை:**\n${(g?.doNotInstructions || [
        'மயக்கத்தில் உள்ளவருக்கு உணவு, தண்ணீர், காபி அல்லது மருந்துகளைக் கொடுக்காதீர்கள்.',
        'வாந்தி எடுக்க வைக்க முயற்சிக்காதீர்கள்.',
      ]).map((d) => `• ${d}`).join('\n')}`;
    } else {
      emergencyReply = `🚨 **${g?.title || 'EMERGENCY DETECTED: Immediate medical attention required.'}**\n\nDO NOT wait for an AI response. Call 1990 (Suwaseriya Free National Ambulance) immediately.\n\n${(g?.immediateInstructions || [
        'Stay with the affected person safely. Do not leave them unattended.',
        'Check whether the person is breathing normally. If not, follow 1990 dispatcher instructions.',
        'If the person is unconscious but breathing, place them into the RECOVERY POSITION on their side.',
      ]).map((i) => `• ${i}`).join('\n')}\n\n**IMPORTANT DO NOTs:**\n${(g?.doNotInstructions || [
        'DO NOT give food, water, drinks, coffee, or medication to an unconscious person.',
        'DO NOT attempt to induce vomiting.',
      ]).map((d) => `• ${d}`).join('\n')}`;
    }

    const suggestions: ChatQuickAction[] = [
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
            : '📞 1927 NDDCB Hotline',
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

    return {
      content: emergencyReply,
      safetyLevel: emergencyCheck.level,
      safetyReason: emergencyCheck.reason,
      emergency: true,
      emergencyData: g,
      sources: [
        {
          id: 'suwaseriya-1990',
          title: '1990 Suwaseriya National Ambulance Service',
          organization: 'Ministry of Health Sri Lanka',
          url: 'https://1990.lk',
          snippet: 'Free Pre-Hospital Emergency Medical Care - Toll Free: 1990',
        },
      ],
      suggestedQuickActions: suggestions,
      language,
    };
  }

  private findNearbySupportCenters(location: { latitude: number; longitude: number }): NearbySupportResult[] {
    const toRadians = (degrees: number) => (degrees * Math.PI) / 180;
    const distanceBetween = (latitude: number, longitude: number) => {
      const latitudeDelta = toRadians(latitude - location.latitude);
      const longitudeDelta = toRadians(longitude - location.longitude);
      const haversine =
        Math.sin(latitudeDelta / 2) ** 2 +
        Math.cos(toRadians(location.latitude)) *
          Math.cos(toRadians(latitude)) *
          Math.sin(longitudeDelta / 2) ** 2;
      return 6371 * 2 * Math.atan2(Math.sqrt(haversine), Math.sqrt(1 - haversine));
    };

    return SUPPORT_CENTERS_DATA
      .filter((center) => Number.isFinite(center.latitude) && Number.isFinite(center.longitude))
      .map<NearbySupportResult>((center) => {
        const verificationStatus: NearbySupportResult['verificationStatus'] =
          center.verificationStatus === 'verified'
            ? 'verified'
            : center.verificationStatus === 'pending'
              ? 'pending'
              : 'unverified';

        return {
          id: center.id,
          name: center.name,
          nameSi: center.nameSi,
          nameTa: center.nameTa,
          phone: center.phone,
          alternativePhone: center.alternativePhone,
          address: center.address,
          addressSi: center.addressSi,
          district: center.district,
          city: center.city,
          distanceKm: distanceBetween(center.latitude, center.longitude),
          serviceTypes: center.serviceTypes,
          isFreeOrGovernmentFunded: center.isFreeOrGovernmentFunded,
          verificationStatus,
          verifiedBy: center.verifiedBy,
          mapsUrl: `https://www.google.com/maps/search/?api=1&query=${center.latitude},${center.longitude}`,
        };
      })
      .sort((a, b) => (a.distanceKm ?? Infinity) - (b.distanceKm ?? Infinity))
      .slice(0, 3);
  }
}

export const aiService = new AIService();
// Export legacy alias for backward compatibility
export const grokService = aiService;
