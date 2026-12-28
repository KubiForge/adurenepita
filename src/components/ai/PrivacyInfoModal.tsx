import React from 'react';
import { Shield, Lock, EyeOff, Trash2, X, CheckCircle2 } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';

interface PrivacyInfoModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const PrivacyInfoModal: React.FC<PrivacyInfoModalProps> = ({ isOpen, onClose }) => {
  const { language } = useLanguage();

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-midnight/80 backdrop-blur-sm animate-fade-in">
      <div className="relative w-full max-w-lg rounded-2xl border border-gold/40 bg-midnight p-5 sm:p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-lg text-ivory/60 hover:text-gold hover:bg-charcoal transition-colors"
          aria-label="Close"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex items-center gap-3 border-b border-charcoal-light pb-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gold/15 border border-gold/30 text-gold">
            <Lock className="h-5 w-5" />
          </div>
          <div>
            <h3 className="font-heading text-base sm:text-lg font-bold text-ivory">
              {language === 'si'
                ? 'පෞද්ගලිකත්වය හා දත්ත ආරක්ෂාව'
                : language === 'ta'
                ? 'தனியுரிமை மற்றும் தரவுப் பாதுகாப்பு'
                : 'AASHI Privacy & Data Protection'}
            </h3>
            <p className="text-[11px] text-ivory/60">
              Beyond the Darkness • Human Safety First
            </p>
          </div>
        </div>

        <div className="mt-4 space-y-3.5 text-xs sm:text-sm text-ivory/80 leading-relaxed">
          <div className="flex items-start gap-2.5">
            <EyeOff className="h-5 w-5 text-gold flex-shrink-0 mt-0.5" />
            <div>
              <strong className="text-ivory block font-semibold">
                {language === 'si' ? 'ගිණුමක් හෝ ලියාපදිංචියක් අවශ්‍ය නොවේ' : '100% Anonymous — No Account Required'}
              </strong>
              <span>
                {language === 'si'
                  ? 'AASHI සහායකයා භාවිතා කිරීමට ඔබගේ නම, දුරකථන අංකය හෝ විද්‍යුත් ලිපිනය ලබාදීම කිසිසේත්ම අවශ්‍ය නොවේ.'
                  : 'You do not need to register, log in, or provide your real name, email, or phone number to talk with AASHI.'}
              </span>
            </div>
          </div>

          <div className="flex items-start gap-2.5">
            <Trash2 className="h-5 w-5 text-gold flex-shrink-0 mt-0.5" />
            <div>
              <strong className="text-ivory block font-semibold">
                {language === 'si' ? 'තාවකාලික මතකය (Ephemeral Session)' : 'Session Memory & Instant Wipe'}
              </strong>
              <span>
                {language === 'si'
                  ? 'යෙදුම සක්‍රිය සංවාදය මෙම බ්‍රවුසර ටැබයේ තාවකාලික මතකයේ තබා ගනී. සංවාදය මකා දැමීමෙන් හෝ ටැබය වසා දැමීමෙන් මෙම දේශීය පිටපත ඉවත් වේ. පණිවිඩ xAI වෙතද යවනු ලැබේ; පහත විස්තර බලන්න.'
                  : 'The app keeps the active conversation in this browser tab’s temporary memory. Clearing the chat or closing the tab removes this local copy. Messages are also sent to xAI; see below.'}
              </span>
            </div>
          </div>

          <div className="flex items-start gap-2.5">
            <Shield className="h-5 w-5 text-gold flex-shrink-0 mt-0.5" />
            <div>
              <strong className="text-ivory block font-semibold">
                {language === 'si' ? 'බාහිර AI සේවාවට දත්ත යැවීම' : 'External AI Provider'}
              </strong>
              <span>
                {language === 'si'
                  ? 'පිළිතුරු ජනනය කිරීමට ඔබේ පණිවිඩ xAI Grok වෙත යවනු ලැබේ. අපගේ API සංවාද ස්ථිරව ගබඩා නොකරයි; නමුත් xAI එහි ප්‍රතිපත්ති අනුව දත්ත සැකසිය හැක. ඔබට යැවීමට අවශ්‍ය නොවන පුද්ගලික තොරතුරු ඇතුළත් නොකරන්න.'
                  : 'Your messages are sent to xAI Grok to generate replies. Our API does not persist conversations, but xAI may process data under its own policies. Do not include sensitive details you do not want sent to the provider.'}
              </span>
            </div>
          </div>

          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="h-5 w-5 text-gold flex-shrink-0 mt-0.5" />
            <div>
              <strong className="text-ivory block font-semibold">
                {language === 'si' ? 'සේවාදායකයේ API යතුරු ආරක්ෂාව' : 'Server-Side API Key Protection'}
              </strong>
              <span>
                {language === 'si'
                  ? 'xAI API යතුර Express සේවාදායකයේ පමණක් තබා ඇත. එය බ්‍රව්සරයට හෝ ඉදිරිපස කේතයට යවනු නොලැබේ.'
                  : 'The xAI API key is held by the Express server and is never sent to the browser or included in frontend code.'}
              </span>
            </div>
          </div>
        </div>

        <div className="mt-5 pt-3 border-t border-charcoal-light flex justify-end">
          <button
            onClick={onClose}
            className="rounded-xl bg-gold hover:bg-champagne text-midnight font-bold px-5 py-2 text-xs transition-colors"
          >
            {language === 'si' ? 'තේරුම් ගත්තා' : 'Understood'}
          </button>
        </div>
      </div>
    </div>
  );
};
