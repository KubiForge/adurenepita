import React, { useState, useEffect, useRef } from 'react';
import { useSafety } from '../../context/SafetyContext';
import { ChatMessage, SourceCitation, ChatQuickAction } from '../../types/chat';
import { aiService, getChatErrorMessage } from '../../services/aiService';
import { AIMessageRenderer } from './AIMessageRenderer';
import { SupportContactCard } from './SupportContactCard';
import { voiceService } from '../../services/voiceService';
import { detectEmergency } from '../../services/emergencyDetector';
import { CONTACT_INFO } from '../../config/contactInfo';
import { EmergencyResponseCard } from './EmergencyResponseCard';
import { NearbyCentersCard } from './NearbyCentersCard';
import { LocationConsentModal } from './LocationConsentModal';
import { PrivacyInfoModal } from './PrivacyInfoModal';
import { VoiceInputButton } from './VoiceInputButton';
import {
  Sparkles,
  Send,
  X,
  RotateCcw,
  RefreshCw,
  ExternalLink,
  ThumbsUp,
  ThumbsDown,
  Copy,
  Check,
  ShieldAlert,
  Compass,
  PhoneCall,
  Volume2,
  VolumeX,
  MapPin,
  Lock,
  Globe,
} from 'lucide-react';
import { Button } from '../common/Button';
import { useLanguage } from '../../context/LanguageContext';

interface AiChatDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenWizard: () => void;
  initialMessage?: string;
}

export const AiChatDrawer: React.FC<AiChatDrawerProps> = ({
  isOpen,
  onClose,
  onOpenWizard,
  initialMessage,
}) => {
  const { language, setLanguage, t } = useLanguage();
  const { triggerSafetyInterruption } = useSafety();

  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [activeLanguage, setActiveLanguage] = useState<'si' | 'en' | 'ta'>(language);
  const [isLocationModalOpen, setIsLocationModalOpen] = useState(false);
  const [isPrivacyModalOpen, setIsPrivacyModalOpen] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    setActiveLanguage(language);
  }, [language]);

  const getWelcomeMessage = (lang: 'si' | 'en' | 'ta'): string => {
    if (lang === 'si') {
      return `ආයුබෝවන්. මම AASHI, Beyond the Darkness හි ඩිජිටල් ආරක්ෂක සහායකයා.\n\nමාර්ගගත හිරිහැර, සයිබර් හිරිහැර, ගිණුම් ආරක්ෂාව හෝ ඩිජිටල් සාක්ෂි සුරක්ෂිතව තබාගැනීම ගැන අසන්න. ඔබට දොස් නොකියා, ප්‍රායෝගිකව සහය වීමට මම මෙහි සිටිමි.`;
    }
    if (lang === 'ta') {
      return `வணக்கம். நான் AASHI, Beyond the Darkness இன் டிஜிட்டல் பாதுகாப்பு உதவியாளர்.\n\nஇணையத் தொல்லை, இணையக் கொடுமைப்படுத்தல், கணக்குப் பாதுகாப்பு அல்லது டிஜிட்டல் ஆதாரங்களைப் பாதுகாப்பது குறித்து கேளுங்கள். குற்றம் சாட்டாமல் நடைமுறை உதவி வழங்குகிறேன்.`;
    }
    return `Hello. I’m AASHI, your digital safety assistant from Beyond the Darkness.\n\nAsk about online harassment, cyberbullying, account security, preserving digital evidence, or finding appropriate support. I’ll offer practical, non-judgmental guidance.`;
  };

  const getInitialActions = (lang: 'si' | 'en' | 'ta'): ChatQuickAction[] => {
    if (lang === 'si') {
      return [
        { label: '🚨 හදිසි පොලිස් සහාය (119)', action: 'call', payload: '119' },
        { label: '📱 මාර්ගගත හිරිහැර', action: 'chat', payload: 'මාර්ගගත හිරිහැරයකට මුහුණ දෙන්නේ නම් ආරක්ෂිතව කළ යුත්තේ කුමක්ද?' },
        { label: '🔐 ගිණුම් ආරක්ෂාව', action: 'chat', payload: 'මගේ මාර්ගගත ගිණුම් ආරක්ෂා කරගන්නේ කෙසේද?' },
        { label: '🧾 ඩිජිටල් සාක්ෂි', action: 'chat', payload: 'ඩිජිටල් සාක්ෂි ආරක්ෂිතව සුරක්ෂිත කරන්නේ කෙසේද?' },
      ];
    }
    if (lang === 'ta') {
      return [
        { label: '🚨 அவசர காவல் உதவி (119)', action: 'call', payload: '119' },
        { label: '📱 இணையத் தொல்லை', action: 'chat', payload: 'இணையத் தொல்லையை பாதுகாப்பாக கையாள என்ன செய்யலாம்?' },
        { label: '🔐 கணக்குப் பாதுகாப்பு', action: 'chat', payload: 'எனது இணையக் கணக்குகளை எவ்வாறு பாதுகாப்பது?' },
        { label: '🧾 டிஜிட்டல் ஆதாரம்', action: 'chat', payload: 'டிஜிட்டல் ஆதாரங்களை எவ்வாறு பாதுகாப்பாகச் சேமிப்பது?' },
      ];
    }
    return [
      { label: '🚨 Police Emergency (119)', action: 'call', payload: '119' },
      { label: '📱 Online harassment', action: 'chat', payload: 'What should I do if I am being harassed online?' },
      { label: '🔐 Secure my accounts', action: 'chat', payload: 'How can I secure my online accounts?' },
      { label: '🧾 Preserve evidence', action: 'chat', payload: 'How can I preserve digital evidence safely?' },
    ];
  };

  // Initialize welcome message
  useEffect(() => {
    setInput('');
    setMessages([
      {
        id: 'msg-welcome-drawer',
        sender: 'assistant',
        content: getWelcomeMessage(activeLanguage),
        timestamp: new Date().toISOString(),
        safetyLevel: 1,
        suggestedQuickActions: getInitialActions(activeLanguage),
      },
    ]);
  }, [activeLanguage]);

  // Handle external prompt (e.g. from Guided Wizard handover)
  useEffect(() => {
    if (initialMessage && isOpen) {
      handleSendMessage(initialMessage);
    }
  }, [initialMessage, isOpen]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  const handleSendMessage = async (
    textToSend?: string,
    userLocation?: { latitude: number; longitude: number },
    isRetry = false
  ) => {
    const text = (textToSend || input).trim();
    if (!text || isLoading) return;

    const userMessage: ChatMessage = {
      id: `usr-${Date.now()}`,
      sender: 'user',
      content: text,
      timestamp: new Date().toISOString(),
      language: activeLanguage,
    };

    if (!isRetry) {
      setInput('');
    } else {
      setMessages((prev) =>
        prev.filter((message) => !(message.isError && message.retryMessage === text))
      );
    }

    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }

    // -------------------------------------------------------------------------
    // CRITICAL: DETERMINISTIC EMERGENCY OVERRIDE
    // Keep emergency guidance local and immediate.
    // -------------------------------------------------------------------------
    const emergencyCheck = detectEmergency(text, activeLanguage);
    if (emergencyCheck.isEmergency) {
      const emergencyResponse = aiService.buildEmergencyResponse(emergencyCheck, activeLanguage);

      const emergencyAiMsg: ChatMessage = {
        id: `asst-emerg-${Date.now()}`,
        sender: 'assistant',
        content: emergencyResponse.content,
        timestamp: new Date().toISOString(),
        safetyLevel: emergencyResponse.safetyLevel,
        safetyReason: emergencyResponse.safetyReason,
        emergencyData: emergencyResponse.emergencyData,
        suggestedQuickActions: emergencyResponse.suggestedQuickActions,
      };

      setMessages((prev) => (isRetry ? [...prev, emergencyAiMsg] : [...prev, userMessage, emergencyAiMsg]));
      setIsLoading(false);

      triggerSafetyInterruption(
        emergencyResponse.safetyLevel,
        emergencyResponse.safetyReason || (emergencyResponse.safetyLevel === 4 ? t('emergency.reason.crisis') : t('emergency.reason.medical'))
      );
      return; // Do not wait on the network for emergency guidance.
    }

    // Normal non-emergency flow
    if (!isRetry) {
      setMessages((prev) => [...prev, userMessage]);
    }
    setIsLoading(true);

    try {
      const history = messages.filter((message) => !message.isError);
      if (isRetry) {
        const failedUserIndex = history
          .map((message) => message.sender === 'user' && message.content === text)
          .lastIndexOf(true);
        if (failedUserIndex >= 0) {
          history.splice(failedUserIndex, 1);
        }
      }
      const response = await aiService.sendMessage({
        message: text,
        conversationHistory: history,
        language: activeLanguage,
        userLocation,
      });

      if (response.safetyLevel >= 3) {
        triggerSafetyInterruption(
          response.safetyLevel,
          response.safetyReason || (response.safetyLevel === 4 ? t('emergency.reason.crisis') : t('emergency.reason.medical'))
        );
      }

      const assistantMessage: ChatMessage = {
        id: `asst-${Date.now()}`,
        sender: 'assistant',
        content: response.content,
        timestamp: new Date().toISOString(),
        safetyLevel: response.safetyLevel,
        safetyReason: response.safetyReason,
        emergencyData: response.emergencyData,
        nearbyCenters: response.nearbyCenters,
        supportContacts: response.supportContacts,
        sources: response.sources,
        suggestedQuickActions: response.suggestedQuickActions,
      };

      setMessages((prev) => [...prev, assistantMessage]);
    } catch (error: unknown) {
      setMessages((prev) => [
        ...prev,
        {
          id: `asst-${Date.now()}`,
          sender: 'assistant',
          content: getChatErrorMessage(error, activeLanguage),
          timestamp: new Date().toISOString(),
          safetyLevel: 1,
          isError: true,
          retryMessage: text,
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleToggleSpeak = (id: string, text: string) => {
    if (speakingId === id) {
      voiceService.stopSpeaking();
      setSpeakingId(null);
    } else {
      voiceService.stopSpeaking();
      const started = voiceService.speakText(text, activeLanguage);
      if (started) {
        setSpeakingId(id);
        const checkDone = setInterval(() => {
          if (!voiceService.isSpeaking()) {
            setSpeakingId(null);
            clearInterval(checkDone);
          }
        }, 500);
      }
    }
  };

  const handleResetChat = () => {
    voiceService.stopSpeaking();
    setSpeakingId(null);
    setMessages([
      {
        id: `msg-${Date.now()}`,
        sender: 'assistant',
        content: getWelcomeMessage(activeLanguage),
        timestamp: new Date().toISOString(),
        safetyLevel: 1,
        suggestedQuickActions: getInitialActions(activeLanguage),
      },
    ]);
  };

  const handleLocationSelected = (location?: { latitude: number; longitude: number }, districtName?: string) => {
    if (location) {
      const prompt =
        activeLanguage === 'si'
          ? 'මගේ වත්මන් ස්ථානයට ආසන්නතම ප්‍රතිකාර මධ්‍යස්ථාන මොනවාද?'
          : 'Find verified treatment centres near my current location.';
      handleSendMessage(prompt, location);
    } else if (districtName) {
      const prompt =
        activeLanguage === 'si'
          ? `${districtName} දිස්ත්‍රික්කයේ ඇති ප්‍රතිකාර මධ්‍යස්ථාන මොනවාද?`
          : `Find verified rehabilitation centres in ${districtName} district.`;
      handleSendMessage(prompt);
    }
  };

  const handleQuickAction = (qa: ChatQuickAction) => {
    if (qa.action === 'wizard') {
      onClose();
      onOpenWizard();
    } else if (qa.action === 'call' && qa.payload) {
      window.location.href = `tel:${qa.payload}`;
    } else if (qa.action === 'location') {
      setIsLocationModalOpen(true);
    } else if (qa.payload) {
      handleSendMessage(qa.payload);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden flex justify-end">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Drawer Surface */}
      <div className="relative z-10 flex h-full min-h-0 w-full max-w-xl flex-col border-l border-gold/30 bg-midnight pb-[env(safe-area-inset-bottom)] shadow-2xl animate-fade-in">
        {/* Header */}
        <div className="p-3.5 sm:px-5 border-b border-charcoal-light bg-charcoal/90 backdrop-blur-md flex items-center justify-between">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="w-9 h-9 rounded-full bg-gold/15 border border-gold/40 flex items-center justify-center text-gold shadow-gold-subtle flex-shrink-0">
              <Sparkles className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="flex flex-wrap items-center gap-1.5 font-heading text-sm sm:text-base font-bold text-ivory">
                <span>AASHI Digital Safety Assistant</span>
                <span className="text-[9px] uppercase px-1.5 py-0.5 rounded bg-midnight text-gold border border-gold/20 font-sans">
                  Grok AI
                </span>
              </h2>
              <p className="text-[11px] text-ivory/60 truncate">
                Digital safety • Messages sent to xAI
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {/* Language Dropdown */}
            <select
              value={activeLanguage}
              onChange={(e) => {
                const newLang = e.target.value as 'si' | 'en' | 'ta';
                setActiveLanguage(newLang);
                setLanguage(newLang);
              }}
              className="bg-midnight border border-charcoal-light rounded-lg px-2 py-1 text-[11px] text-ivory focus:outline-none cursor-pointer"
              aria-label="Language selection"
            >
              <option value="en">English</option>
              <option value="si">සිංහල</option>
              <option value="ta">தமிழ்</option>
            </select>

            <button
              onClick={() => setIsPrivacyModalOpen(true)}
              className="p-1.5 rounded-lg text-ivory/60 hover:text-gold hover:bg-charcoal-light transition-colors"
              title="Privacy Notice"
              aria-label="Privacy notice"
            >
              <Lock className="w-4 h-4" />
            </button>

            <button
              onClick={handleResetChat}
              className="p-1.5 rounded-lg text-ivory/60 hover:text-gold hover:bg-charcoal-light transition-colors"
              title={t('chat.reset')}
              aria-label={t('chat.reset')}
            >
              <RotateCcw className="w-4 h-4" />
            </button>

            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-ivory/60 hover:text-gold hover:bg-charcoal-light transition-colors"
              aria-label={t('cta.close')}
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Guided Wizard Callout */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-charcoal-light bg-charcoal/60 px-4 py-2 text-xs">
          <span className="text-ivory/70 flex items-center gap-1.5 text-[11px]">
            <Compass className="w-3.5 h-3.5 text-gold" />
            <span>Need a personalized step-by-step recommendation?</span>
          </span>
          <button
            onClick={() => {
              onClose();
              onOpenWizard();
            }}
            className="text-gold font-semibold hover:underline text-[11px] flex items-center gap-1"
          >
            <span>{t('cta.startWizard')}</span>
          </button>
        </div>

        {/* Chat Messages Body */}
        <div className="flex-1 overflow-y-auto p-3.5 sm:p-5 space-y-4">
          {messages.map((msg) => {
            const isUser = msg.sender === 'user';
            const hasEmergency = msg.emergencyData?.isEmergency || (msg.safetyLevel || 1) >= 3;

            return (
              <div
                key={msg.id}
                className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[94%] sm:max-w-[88%] min-w-0 break-words rounded-2xl p-3 sm:p-4 text-xs sm:text-sm leading-relaxed space-y-2 ${
                    isUser
                      ? 'bg-gradient-to-r from-gold to-champagne text-midnight font-medium rounded-tr-none shadow-md'
                      : hasEmergency
                      ? 'bg-midnight border border-red-500/50 text-ivory rounded-tl-none shadow-md'
                      : msg.isError
                      ? 'bg-red-950/40 border border-red-500/30 text-red-200 rounded-tl-none'
                      : 'bg-charcoal border border-charcoal-light text-ivory rounded-tl-none shadow-sm'
                  }`}
                >
                  {/* Emergency Response Card */}
                  {!isUser && msg.emergencyData && (
                    <EmergencyResponseCard guidance={msg.emergencyData} />
                  )}

                  {/* Message Content */}
                  {isUser ? (
                    <div className="whitespace-pre-wrap leading-6">{msg.content}</div>
                  ) : (
                    <AIMessageRenderer content={msg.content} />
                  )}

                  {!isUser && msg.supportContacts?.map((contact) => (
                    <SupportContactCard key={contact.id} contact={contact} />
                  ))}

                  {msg.isError && msg.retryMessage && !isLoading && (
                    <button
                      onClick={() => handleSendMessage(msg.retryMessage, undefined, true)}
                      className="inline-flex items-center gap-1.5 pt-1 text-xs font-semibold text-gold hover:underline"
                      aria-label="Retry sending message"
                    >
                      <RefreshCw className="h-3 w-3" />
                      Retry
                    </button>
                  )}

                  {/* Nearby Centers Card */}
                  {!isUser && msg.nearbyCenters && msg.nearbyCenters.length > 0 && (
                    <NearbyCentersCard centers={msg.nearbyCenters} />
                  )}

                  {/* Sources Citations */}
                  {!isUser && msg.sources && msg.sources.length > 0 && (
                    <div className="mt-3 pt-2.5 border-t border-charcoal-light/60">
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-gold/80 block mb-1">
                        Verified Sources:
                      </span>
                      <div className="space-y-1">
                        {msg.sources.map((src) => (
                          <a
                            key={src.id}
                            href={src.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[11px] text-champagne hover:underline flex items-center gap-1.5 py-0.5"
                          >
                            <ExternalLink className="w-3 h-3 text-gold flex-shrink-0" />
                            <span>{src.title} ({src.organization})</span>
                          </a>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Actions & Timestamp Bar */}
                  <div className="mt-2 pt-2 flex items-center justify-between text-[10px] text-ivory/40 border-t border-charcoal-light/40">
                    <span>
                      {new Date(msg.timestamp).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>

                    {!isUser && (
                      <div className="flex items-center gap-2">
                        {/* Audio speak */}
                        <button
                          onClick={() => handleToggleSpeak(msg.id, msg.content)}
                          className={`hover:text-gold transition-colors ${speakingId === msg.id ? 'text-gold' : ''}`}
                          title="Read aloud"
                          aria-label="Read aloud"
                        >
                          {speakingId === msg.id ? (
                            <VolumeX className="w-3 h-3 text-gold" />
                          ) : (
                            <Volume2 className="w-3 h-3" />
                          )}
                        </button>

                        {/* Copy */}
                        <button
                          onClick={() => handleCopy(msg.id, msg.content)}
                          className="hover:text-gold transition-colors"
                          title={t('chat.copy')}
                          aria-label="Copy message"
                        >
                          {copiedId === msg.id ? (
                            <Check className="w-3 h-3 text-emerald-400" />
                          ) : (
                            <Copy className="w-3 h-3" />
                          )}
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Quick Action Chips */}
                {!isUser && msg.suggestedQuickActions && (
                  <div className="flex flex-wrap gap-1.5 mt-2 max-w-[94%]">
                    {msg.suggestedQuickActions.map((qa, idx) => (
                      <button
                        key={idx}
                        onClick={() => handleQuickAction(qa)}
                        className="text-xs px-2.5 py-1 rounded-lg bg-charcoal hover:bg-gold/15 text-gold border border-gold/30 hover:border-gold transition-all text-left flex items-center gap-1"
                      >
                        {qa.action === 'call' && <PhoneCall className="w-3 h-3 text-red-400" />}
                        {qa.action === 'location' && <MapPin className="w-3 h-3" />}
                        {qa.action === 'wizard' && <Compass className="w-3 h-3" />}
                        <span>{qa.label}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}

          {isLoading && (
            <div className="flex items-center gap-2 text-ivory/50 text-xs p-2.5 rounded-xl bg-charcoal/50 border border-charcoal-light w-fit">
              <Sparkles className="w-3.5 h-3.5 text-gold animate-spin" />
              <span>AASHI is preparing a practical, non-judgmental response...</span>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Input Bar */}
        <div className="p-3 sm:p-4 border-t border-charcoal-light bg-charcoal/80 space-y-2">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendMessage();
            }}
            className="flex items-end gap-2"
          >
            <div className="relative flex-1 rounded-xl border border-charcoal-light bg-midnight focus-within:border-gold transition-all">
              <textarea
                ref={textareaRef}
                rows={1}
                placeholder={
                  activeLanguage === 'si'
                    ? 'ඔබේ ගැටලුව ලියන්න (Enter යවන්න)...'
                    : 'Ask AASHI about digital safety...'
                }
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleSendMessage();
                  }
                }}
                disabled={isLoading}
                className="w-full resize-none bg-transparent px-3 py-2.5 text-xs sm:text-sm text-ivory placeholder:text-ivory/40 focus:outline-none max-h-32"
              />
            </div>

            {/* Voice input button */}
            <VoiceInputButton
              language={activeLanguage}
              onTranscript={(transcript) => {
                setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
              }}
              disabled={isLoading}
            />

            <Button
              type="submit"
              variant="gold"
              disabled={!input.trim() || isLoading}
              className="px-3.5 py-2.5 text-xs sm:text-sm"
              aria-label={t('chat.send')}
            >
              <Send className="w-4 h-4 text-midnight" />
            </Button>
          </form>

          <div className="flex items-center justify-between text-[10px] text-ivory/40 px-1">
            <span>Police emergency: 119 • Medical emergency: 1990</span>
            <button
              onClick={() => setIsLocationModalOpen(true)}
              className="text-gold hover:underline flex items-center gap-0.5"
            >
              <MapPin className="w-2.5 h-2.5" />
              <span>Recovery services</span>
            </button>
          </div>
        </div>
      </div>

      <LocationConsentModal
        isOpen={isLocationModalOpen}
        onClose={() => setIsLocationModalOpen(false)}
        onLocationSelected={handleLocationSelected}
      />

      <PrivacyInfoModal
        isOpen={isPrivacyModalOpen}
        onClose={() => setIsPrivacyModalOpen(false)}
      />
    </div>
  );
};
