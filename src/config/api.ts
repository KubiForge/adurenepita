/**
 * Backend API & Environment Configuration
 */

export const API_CONFIG = {
  // Google Apps Script Web App Deployment URL
  // Configurable via VITE_APPS_SCRIPT_URL in .env
  appsScriptUrl: import.meta.env.VITE_APPS_SCRIPT_URL || '',

  // Node/Express API that owns the Grok credential.
  aiApiUrl:
    import.meta.env.VITE_API_BASE_URL ||
    (import.meta.env.DEV ? 'http://localhost:5001' : ''),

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
