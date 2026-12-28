/**
 * Backend API & Environment Configuration
 */

export const API_CONFIG = {
  // Google Apps Script Web App Deployment URL
  // Configurable via VITE_APPS_SCRIPT_URL in .env
  appsScriptUrl: import.meta.env.VITE_APPS_SCRIPT_URL || '',

  // Same-origin Vercel serverless API. Set VITE_API_BASE_URL only when the API
  // is hosted by a separate origin/project.
  aiApiUrl: import.meta.env.VITE_API_BASE_URL || '',

  firebase: {
    apiKey: import.meta.env.VITE_FIREBASE_API_KEY || '',
    authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || '',
    projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || '',
    appId: import.meta.env.VITE_FIREBASE_APP_ID || '',
  },

  // Environment Mode
  isProduction: import.meta.env.PROD,
  isDemoMode: !import.meta.env.VITE_APPS_SCRIPT_URL,

  // Selected AI provider
  aiProvider: 'grok',
  aiModel: 'grok-4.7',

  // Request timeouts in milliseconds
  timeoutMs: 35000,

  // Frontend session cap; the Express API enforces server-side rate limiting.
  maxChatMessagesPerSession: 30,

  // Feature Flags
  features: {
    voiceInput: true, // Progressive enhancement via Web Speech API
    realTimeGrok: true,
    leafletMaps: true,
    interactiveQuiz: true,
    donationsEnabled: true,
  },
};

export function resolveChatEndpoint(configuredBaseUrl = API_CONFIG.aiApiUrl): string {
  const baseUrl = configuredBaseUrl.trim().replace(/\/+$/, '');
  if (!baseUrl) return '/api/chat/message';

  if (typeof window !== 'undefined') {
    try {
      const configured = new URL(baseUrl, window.location.origin);
      if (configured.origin === window.location.origin) return '/api/chat/message';
    } catch {
      // Fall through to the relative/external-base normalization below.
    }
  }

  if (/\/api\/chat\/message$/i.test(baseUrl)) return baseUrl;
  if (/\/api\/chat$/i.test(baseUrl)) return `${baseUrl}/message`;

  const normalized = baseUrl
    .replace(/\/api\/chat\/message$/i, '')
    .replace(/\/api\/chat$/i, '')
    .replace(/(?:\/api)+$/i, '');
  return `${normalized}/api/chat/message`;
}
