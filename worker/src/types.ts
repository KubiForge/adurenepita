export interface Env {
  GEMINI_API_KEY: string;
  GEMINI_MODEL?: string;
  ALLOWED_ORIGINS?: string;
  AI_PROVIDER?: string;
}

export interface ChatMessagePayload {
  role: 'user' | 'assistant';
  content: string;
}

export interface ChatRequestPayload {
  message: string;
  history?: ChatMessagePayload[];
  conversationHistory?: ChatMessagePayload[];
  language?: 'si' | 'en' | 'ta';
  userLocation?: {
    latitude?: number;
    longitude?: number;
  };
}

export interface SourceCitation {
  id: string;
  title: string;
  organization: string;
  url: string;
  snippet?: string;
}

export interface ChatQuickAction {
  label: string;
  action: 'call' | 'navigate' | 'chat' | 'location' | 'wizard';
  payload?: string;
}

export interface NearbySupportResult {
  id: string;
  name: string;
  nameSi?: string;
  nameTa?: string;
  phone: string;
  alternativePhone?: string;
  address: string;
  addressSi?: string;
  district: string;
  city?: string;
  distanceKm?: number;
  serviceTypes: string[];
  isFreeOrGovernmentFunded: boolean;
  verificationStatus: 'verified' | 'certified' | 'pending';
  verifiedBy: string;
  mapsUrl?: string;
}

export interface EmergencyGuidance {
  isEmergency: boolean;
  severity: 'critical' | 'high' | 'urgent' | 'moderate' | 'standard';
  title: string;
  emergencyNumber: string;
  crisisNumber?: string;
  nddcbNumber?: string;
  nimhNumber?: string;
  immediateInstructions: string[];
  doNotInstructions: string[];
  recommendedAction: string;
}

export interface ChatResponsePayload {
  success: boolean;
  reply?: string;
  safetyLevel?: 1 | 2 | 3 | 4;
  safetyReason?: string;
  emergency?: boolean;
  emergencyData?: EmergencyGuidance;
  sources?: SourceCitation[];
  suggestions?: ChatQuickAction[];
  nearbyCenters?: NearbySupportResult[];
  language?: 'si' | 'en' | 'ta';
  error?: string;
  retryAfter?: number;
}
