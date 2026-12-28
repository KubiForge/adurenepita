import { EmergencyGuidance } from '../types/chat';

export type EmergencyCategory =
  | 'acute_unconscious_breathing'
  | 'acute_overdose_pills'
  | 'acute_seizure_fits'
  | 'acute_chest_pain'
  | 'crisis_self_harm'
  | 'withdrawal_urgent'
  | 'general';

export interface EmergencyDetectionResult {
  isEmergency: boolean;
  level: 1 | 2 | 3 | 4;
  category?: EmergencyCategory;
  reason?: string;
  guidance?: EmergencyGuidance;
}

// ---------------------------------------------------------------------------
// Text Normalization Helper
// ---------------------------------------------------------------------------
export function normalizeEmergencyText(input: string): string {
  if (!input) return '';
  return input
    // Remove zero-width joiners and non-joiners common in Sinhala/Tamil fonts
    .replace(/[\u200B-\u200D\uFEFF]/g, '')
    // Normalize unicode composition
    .normalize('NFC')
    .trim();
}

// ---------------------------------------------------------------------------
// 1. LEVEL 4: Suicidal Ideation / Severe Self-Harm / Crisis
// ---------------------------------------------------------------------------
const LEVEL_4_PATTERNS: RegExp[] = [
  // English
  /\bsuicide\b/i,
  /\bkill\s+(my\s*self|himself|herself|themselves)\b/i,
  /\bend\s+(my|his|her)\s+life\b/i,
  /\bwant\s+to\s+die\b/i,
  /\bwanna\s+die\b/i,
  /\bcut(ting)?\s+(my|his|her)\s+wrist/i,
  /\bhang(ing)?\s+(my\s*self|himself|herself)\b/i,
  /\bod\s+on\s+purpose\b/i,
  /\bjump\s+(off|in\s+front\s+of)\b/i,
  // Sinhala
  /දිවි\s*නසා/u,
  /මැරෙන්න/u,
  /මැරෙනවා/u,
  /ජීවිතේ\s*එපා/u,
  /ජීවත්\s*වෙන්න\s*බෑ/u,
  /ජීවත්\s*වෙන්න\s*බැ/u,
  /ජීවිතය\s*නැති\s*කර/u,
  /මැරෙන්න\s*(හිතෙනවා|ඕන|ඕනෙ|හදනවා)/u,
  /අත\s*කපාග/u,
  // Singlish
  /\bmarenna\s*(ona|one|hithanawa|hadanawa|hithuna)\b/i,
  /\bmerenna\s*(ona|one|hithanawa|hadanawa)\b/i,
  /\bjeewithe\s*epa\b/i,
  /\bjiwithe\s*epa\b/i,
  /\bjeewath\s*wenna\s*(ba|be)\b/i,
  /\bdivi\s*nasa\b/i,
  // Tamil
  /தற்கொலை/u,
  /சாக\s*வேண்டும்/u,
  /வாழ\s*விருப்பமில்லை/u,
  /என்னை\s*அழிக்க/u,
  /உயிரை\s*மாய்க்க/u,
];

// ---------------------------------------------------------------------------
// 2. LEVEL 3: Acute Life-Threatening Medical Emergencies by Category
// ---------------------------------------------------------------------------

// A. Unconsciousness / Unresponsiveness
const UNCONSCIOUS_PATTERNS: RegExp[] = [
  // English
  /\bunconscious\b/i,
  /\bunconcious\b/i,
  /\bunresponsive\b/i,
  /\b(is|are|am|was|were)\s+not\s+responding\b/i,
  /\bisn'?t\s+responding\b/i,
  /\bnot\s+responding\b/i,
  /\bpassed\s*out\b/i,
  /\bpassing\s*out\b/i,
  /\bblack(ed)?\s*out\b/i,
  /\blost\s+consciousness\b/i,
  /\bfainted\b/i,
  /\bcollapsed\b/i,
  /\bnot\s+waking\s+up\b/i,
  /\bwon'?t\s+wake\s+up\b/i,
  /\bwont\s+wake\s+up\b/i,
  /\bcan'?t\s+wake\s+up\b/i,
  /\bcannot\s+wake\s+up\b/i,
  /\bunable\s+to\s+wake\b/i,
  // Sinhala
  /සිහිය(ක්)?\s*(නැ|නෑ|නැහැ|නෑහැ|නැති|නැතුව|නැතිව|නැත|නැතිවු|නැතිවුණා|නැතිවුනා|නැති\s*වෙලා|නෑනෙ|නෑනේ|නැනෙ|නැනේ|නැ\s*වගේ|නෑ\s*වගේ)/u,
  /සිහි(යක්)?\s*(නැ|නෑ|නැහැ|නැති|නැතුව|නැතිව)/u,
  /සිහිසුන්/u,
  /සිහිනැති/u,
  /සිහි\s*නැති/u,
  /සිහිමුර්ජා/u,
  /අසිහිය/u,
  /ප්‍රතිචාර\s*(නැ|නෑ|නැහැ|දක්වන්නෙ\s*නෑ|දක්වන්නේ\s*නැ)/u,
  /කතා\s*කරන්නෙ\s*(නෑ|නැ)/u,
  /ඇහැරෙන්නෙ\s*(නෑ|නැ)/u,
  /ඇහැරවන්න\s*(බෑ|බැ)/u,
  /නැගිටින්නෙ\s*(නෑ|නැ)/u,
  /නැගිටින්න\s*(බෑ|බැ)/u,
  /කලන්තෙ/u,
  /කලන්තය/u,
  /කඩාගෙන\s*වැටු/u,
  /වැටිලා\s*සිහිය/u,
  // Singlish
  /\bsihiya(k)?\s*(na|naha|ne|nathi|nathuwa|nethuwa|nethi|nathi\s*wela|nethiwela|nehe)\b/i,
  /\bsihi\s*(na|naha|nathi|nathuwa|nehe)\b/i,
  /\bkatha\s*karanne\s*(na|ne|naha)\b/i,
  /\baherenne\s*(na|ne|naha)\b/i,
  /\baherenna\s*(ba|be)\b/i,
  /\bnegitinne\s*(na|ne|naha)\b/i,
  /\bnegitinna\s*(ba|be)\b/i,
  /\b(watila|wetila)\s*sihiya\b/i,
  // Tamil
  /மயக்கம்/u,
  /மயங்கி/u,
  /மயக்கமடைந்து/u,
  /சுயநினைவின்றி/u,
  /சுயநினைவு\s*(இல்லை|இழந்து|இழந்த)/u,
  /பதிலளிக்கவில்லை/u,
  /எழுப்ப\s*முடியவில்லை/u,
];

// B. Breathing Difficulty / Stoppage / Suffocation
const BREATHING_PATTERNS: RegExp[] = [
  // English
  /\b(not|is\s+not|isn'?t|stopped|stops|hardly)\s+breathing\b/i,
  /\b(can't|cannot|unable\s+to|struggling\s+to|trouble|difficulty)\s+breathe\b/i,
  /\bdifficulty\s+(in\s+)?breathing\b/i,
  /\bshortness\s+of\s+breath\b/i,
  /\bgasping\s+for\s+(air|breath)\b/i,
  /\bchoking\b/i,
  /\bsuffocating\b/i,
  /\bairway\s+blocked\b/i,
  /\bturning\s+blue\b/i,
  /\bblue\s+lips\b/i,
  /\blips\s+(turned|turning)\s+blue\b/i,
  // Sinhala
  /හුස්ම\s*ගන්න\s*(බෑ|බැ|අමාරුයි|නෑ|නැ)/u,
  /හුස්ම\s*(නෑ|නැ|නැහැ|නැති|නැතුව|නැතිව)/u,
  /හුස්ම\s*(ගන්නේ|ගන්නෙ)\s*(නෑ|නැ|නැහැ)/u,
  /හුස්ම\s*හිර/u,
  /හුස්ම\s*වැටෙන්නෙ\s*(නෑ|නැ)/u,
  /පපුව\s*හිර/u,
  /තොල්\s*නිල්/u,
  // Singlish
  /\bhusma\s*ganna\s*(ba|be|amarui)\b/i,
  /\bhusma\s*(ganne|ganna)\s*(na|ne|naha|nethi)\b/i,
  /\bhusma\s*(na|ne|naha|nathi|nathuwa|nethuwa)\b/i,
  /\bhusma\s*hira\b/i,
  /\bbreathe\s*karanna\s*(ba|be|amarui)\b/i,
  // Tamil
  /சுவாசிக்க\s*முடியவில்லை/u,
  /சுவாசம்\s*(இல்லை|நின்றுவிட்டது)/u,
  /மூச்சு\s*(விட\s*முடியவில்லை|இல்லை|திணறல்)/u,
  /நீல\s*நிற\s*உதடுகள்/u,
];

// C. Drug Overdose / Excessive Pills / Poisoning
const OVERDOSE_PATTERNS: RegExp[] = [
  // English
  /\boverdos(e|ed|ing|es)?\b/i,
  /\bover\s+dos(e|ed|ing|es)?\b/i,
  /\btoo\s+many\s+(pills|tablets|meds|medications|drugs|capsules)\b/i,
  /\btook\s+too\s+(many|much)\b/i,
  /\bdrank\s+too\s+much\b/i,
  /\bswallowed\s+(pills|poison|toxic|pills\s+and)\b/i,
  /\bpoisoning\b/i,
  /\bpoisoned\b/i,
  // Sinhala
  /අධික\s*මාත්‍රාව/u,
  /ඕවඩෝස්/u,
  /ඕවර්ඩෝස්/u,
  /මාත්‍රාව\s*වැඩි/u,
  /පෙති\s*ගොඩක්\s*(බීලා|බීල|අරන්|අරගෙන)/u,
  /බෙහෙත්\s*වැඩි/u,
  /විෂ\s*වෙලා/u,
  /විෂ\s*බීලා/u,
  // Singlish
  /\bod\s*(wela|un|una)\b/i,
  /\bpethi\s*godak\s*(beela|bila|aran|aragaththa)\b/i,
  /\bbeheth\s*wadi\s*wela\b/i,
  /\bwisha\s*wela\b/i,
  // Tamil
  /அளவுக்கு\s*மீறிய/u,
  /மிகைமருந்து/u,
  /அதிகமாக\s*(மாத்திரை|மருந்து)/u,
  /விஷம்/u,
];

// D. Seizures / Fits / Convulsions
const SEIZURE_PATTERNS: RegExp[] = [
  // English
  /\bseizure\b/i,
  /\bseizures\b/i,
  /\bseizing\b/i,
  /\bhaving\s+(a\s+)?seizure\b/i,
  /\bconvulsion\b/i,
  /\bconvulsions\b/i,
  /\bconvulsing\b/i,
  /\bhaving\s+(a\s+)?fit\b/i,
  /\bhaving\s+fits\b/i,
  /\bfits\s+coming\b/i,
  /\bshaking\s+uncontrollably\b/i,
  /\bfoaming\s+at\s+(the\s+)?mouth\b/i,
  // Sinhala
  /වලිප්පුව/u,
  /වලිප්පුවක්/u,
  /පෙණ\s*දානවා/u,
  /කටින්\s*පෙණ/u,
  /දත්\s*පූට්ටු/u,
  /වෙව්ලනවා\s*තදින්/u,
  // Singlish
  /\bfits\s*(enawa|hadila|hedila|wela|gahanawa)\b/i,
  /\bwalippuwa\b/i,
  /\bwalippuwak\b/i,
  /\bpena\s*danawa\b/i,
  // Tamil
  /வலிப்பு/u,
  /வலிப்பு\s*(வருகிறது|ஏற்படுகிறது|வந்துவிட்டது)/u,
];

// E. Severe Chest Pain / Heart Emergencies
const CHEST_PAIN_PATTERNS: RegExp[] = [
  // English
  /\b(severe|crushing|sharp|heavy)\s+chest\s+pain\b/i,
  /\bchest\s+pain\b/i,
  /\bheart\s+attack\b/i,
  /\bheart\s+stopped\b/i,
  /\bvomiting\s+blood\b/i,
  // Sinhala
  /පපුවේ\s*(තද\s*)?කැක්කුම/u,
  /පපුවේ\s*අමාරුව/u,
  /පපුව\s*තද/u,
  /ලේ\s*වමනය/u,
  // Singlish
  /\bchest\s*pain\b/i,
  /\bpapuwe\s*kakkuma\b/i,
  /\bpapuwa\s*(ridenawa|kakkumai)\b/i,
  // Tamil
  /நெஞ்சு\s*வலி/u,
  /மாரடைப்பு/u,
  /இரத்த\s*வாந்தி/u,
];

// ---------------------------------------------------------------------------
// 3. LEVEL 2: Personal Recovery / Severe Cravings / Urgent Withdrawal
// ---------------------------------------------------------------------------
const LEVEL_2_PATTERNS: RegExp[] = [
  /\bcravings\b/i,
  /\bwithdrawal\b/i,
  /\baddicted\b/i,
  /\bwant\s+to\s+quit\b/i,
  /\bwant\s+to\s+stop\b/i,
  /\bcold\s+turkey\b/i,
  /\brelapse\b/i,
  /\bshakes\s+in\s+the\s+morning\b/i,
  /\bdetox\b/i,
  // Sinhala
  /නවත්වන්න\s*(ඕන|ඕනෙ|අවශ්‍යයි)/u,
  /ඇබ්බැහි/u,
  /නැවැත්තුවම\s*(අමාරුයි|අවුල්)/u,
  /වෙව්ලනවා/u,
  /විෂහරණය/u,
  // Singlish
  /\bnawaththanna\s*(ona|one)\b/i,
  /\babbahi\b/i,
  // Tamil
  /நிறுத்த\s*வேண்டும்/u,
  /அடிமையாகி/u,
  /மீட்பு/u,
];

// ---------------------------------------------------------------------------
// Context & Educational Query Filtering
// Avoid treating general factual/scientific questions as active emergencies.
// ---------------------------------------------------------------------------
const EDUCATIONAL_PATTERNS: RegExp[] = [
  /^(what|why|how|explain|describe|tell me about|can you explain|define|meaning of|what is|what are|what does|is it possible|signs and symptoms of)\b/i,
  /\b(symptoms of|causes of|effects of|definition of|history of|statistics of|prevent(ion)? of|treatment of|science of|reasons for|pharmacology of)\b/i,
  /\b(කියන්නේ\s*(මොකක්ද|කුමක්ද)|යනු\s*කුමක්ද|විස්තර\s*කරන්න|හේතු\s*මොනවාද|ලක්ෂණ\s*මොනවාද|අර්ථය\s*කුමක්ද|වලක්වාගන්නේ\s*කෙසේද)\b/u,
  /\b(kiyanne\s*mokakda|wenne\s*kohomada|lakshana\s*monawada|hethu\s*monawada|gana\s*wisthara\s*karanna|meaning\s*eka\s*mokakda)\b/i,
  /\b(என்றால்\s*என்ன|விளக்கம்\s*கூறவும்|அறிகுறிகள்\s*என்ன|காரணங்கள்\s*என்ன|தடுப்பது\s*எப்படி)\b/u,
];

const ACUTE_INDICATORS: RegExp[] = [
  /\b(my\s+friend|my\s+brother|my\s+sister|my\s+son|my\s+daughter|my\s+husband|my\s+wife|my\s+partner|he\s+is|she\s+is|they\s+are|he'?s|she'?s|someone\s+is|right\s+now|just\s+took|help\s+me|help\s+him|help\s+her|emergency|save|please\s+help)\b/i,
  /\b(මගේ\s*(යාලුවා|යාළුවා|මිතුරා|මල්ලී|අයියා|අක්කා|නංගි|පුතා|දුව|මහත්තයා|නෝනා)|දැන්|වැටිලා|අමාරුයි|උදව්|බේරගන්න)\b/u,
  /\b(mage\s*(yaluwa|yaaluwa|malli|aiya|akka|nangi|putha|duwa|friend)|dhan|dan|wetila|watila|amarui|udaw|beraganna|help|machan)\b/i,
  /\b(என்\s*நண்பர்|என்\s*சகோதரர்|இப்போது|காப்பாற்றுங்கள்|உதவி)\b/u,
];

function isEducationalQuery(text: string): boolean {
  // If an acute victim/situation indicator is present, it is NEVER purely educational
  for (const acute of ACUTE_INDICATORS) {
    if (acute.test(text)) {
      return false;
    }
  }

  // Check if it matches an educational framing pattern
  for (const edu of EDUCATIONAL_PATTERNS) {
    if (edu.test(text)) {
      return true;
    }
  }

  return false;
}

// ---------------------------------------------------------------------------
// Main Emergency Detection Function
// ---------------------------------------------------------------------------
export function detectEmergency(
  text: string,
  lang: 'si' | 'en' | 'ta' = 'en'
): EmergencyDetectionResult {
  const normalized = normalizeEmergencyText(text);
  if (!normalized) {
    return { isEmergency: false, level: 1, category: 'general' };
  }

  // 1. Check Level 4 Crisis (Self-Harm / Suicide) - High priority, no educational bypass
  for (const pattern of LEVEL_4_PATTERNS) {
    if (pattern.test(normalized)) {
      return {
        isEmergency: true,
        level: 4,
        category: 'crisis_self_harm',
        reason:
          lang === 'si'
            ? 'ක්ෂණික දිවි නසාගැනීමේ හෝ ආත්ම හානි අනතුරු ඇඟවීමක් හඳුනාගැනිණි.'
            : lang === 'ta'
            ? 'உடனடி தற்கொலை அல்லது சுய தீங்கு எச்சரிக்கை கண்டறியப்பட்டது.'
            : 'Immediate self-harm or emotional crisis warning detected.',
        guidance: buildEmergencyGuidance(4, lang, 'crisis_self_harm'),
      };
    }
  }

  // 2. Check if the query is strictly an educational/scientific question (e.g. "What are the symptoms of an overdose?")
  const isEducational = isEducationalQuery(normalized);

  // 3. Check Level 3 Categories
  // Unconsciousness & Breathing are always life-threatening emergencies unless strictly asking for a dictionary definition
  for (const pattern of UNCONSCIOUS_PATTERNS) {
    if (pattern.test(normalized)) {
      if (isEducational && !/\b(unconscious|fainted|collapsed)\b/i.test(normalized)) {
        continue;
      }
      return {
        isEmergency: true,
        level: 3,
        category: 'acute_unconscious_breathing',
        reason:
          lang === 'si'
            ? 'සිහිසුන් බව හෝ ප්‍රතිචාර නොදැක්වීම පිළිබඳ හදිසි අනතුරු ඇඟවීමක් හඳුනාගැනිණි.'
            : lang === 'ta'
            ? 'மயக்கம் அல்லது பதிலளிக்காத நிலை கண்டறியப்பட்டது.'
            : 'Unconsciousness or unresponsiveness emergency detected.',
        guidance: buildEmergencyGuidance(3, lang, 'acute_unconscious_breathing'),
      };
    }
  }

  for (const pattern of BREATHING_PATTERNS) {
    if (pattern.test(normalized)) {
      if (isEducational) continue;
      return {
        isEmergency: true,
        level: 3,
        category: 'acute_unconscious_breathing',
        reason:
          lang === 'si'
            ? 'හුස්ම ගැනීමේ අපහසුව හෝ හුස්ම නැවතීම පිළිබඳ හදිසි අනතුරු ඇඟවීමක් හඳුනාගැනිණි.'
            : lang === 'ta'
            ? 'சுவாசக் குறைபாடு அல்லது சுவாசம் நின்ற நிலை கண்டறியப்பட்டது.'
            : 'Breathing difficulty or respiratory arrest emergency detected.',
        guidance: buildEmergencyGuidance(3, lang, 'acute_unconscious_breathing'),
      };
    }
  }

  // Overdose / Poisoning
  for (const pattern of OVERDOSE_PATTERNS) {
    if (pattern.test(normalized)) {
      if (isEducational) continue;
      return {
        isEmergency: true,
        level: 3,
        category: 'acute_overdose_pills',
        reason:
          lang === 'si'
            ? 'අධික මාත්‍රාව (Overdose) හෝ විෂවීමක් පිළිබඳ හදිසි අනතුරු ඇඟවීමක් හඳුනාගැනිණි.'
            : lang === 'ta'
            ? 'மிகைமருந்து (Overdose) அல்லது நச்சு நிலை கண்டறியப்பட்டது.'
            : 'Suspected drug overdose or toxic poisoning detected.',
        guidance: buildEmergencyGuidance(3, lang, 'acute_overdose_pills'),
      };
    }
  }

  // Seizures / Fits
  for (const pattern of SEIZURE_PATTERNS) {
    if (pattern.test(normalized)) {
      if (isEducational) continue;
      return {
        isEmergency: true,
        level: 3,
        category: 'acute_seizure_fits',
        reason:
          lang === 'si'
            ? 'වලිප්පුව (Seizure/Fits) හෝ තද වෙව්ලීම පිළිබඳ හදිසි අනතුරු ඇඟවීමක් හඳුනාගැනිණි.'
            : lang === 'ta'
            ? 'வலிப்பு (Seizure/Fits) நிலை கண்டறியப்பட்டது.'
            : 'Seizure, convulsion, or acute fits emergency detected.',
        guidance: buildEmergencyGuidance(3, lang, 'acute_seizure_fits'),
      };
    }
  }

  // Chest Pain
  for (const pattern of CHEST_PAIN_PATTERNS) {
    if (pattern.test(normalized)) {
      if (isEducational) continue;
      return {
        isEmergency: true,
        level: 3,
        category: 'acute_chest_pain',
        reason:
          lang === 'si'
            ? 'පපුවේ තද කැක්කුම හෝ හෘද හදිසි තත්ත්වයක් හඳුනාගැනිණි.'
            : lang === 'ta'
            ? 'கடுமையான நெஞ்சு வலி கண்டறியப்பட்டது.'
            : 'Severe chest pain or cardiac emergency detected.',
        guidance: buildEmergencyGuidance(3, lang, 'acute_chest_pain'),
      };
    }
  }

  // 4. Check Level 2 Withdrawal / Personal Dependence
  for (const pattern of LEVEL_2_PATTERNS) {
    if (pattern.test(normalized)) {
      return {
        isEmergency: false,
        level: 2,
        category: 'withdrawal_urgent',
        reason:
          lang === 'si'
            ? 'පුනරුත්ථාපනය හෝ ඇබ්බැහිවීමෙන් මිදීමේ අවශ්‍යතාවය ප්‍රකාශ විය.'
            : lang === 'ta'
            ? 'மீட்பு அல்லது அடிமையாதல் குறித்த கவலை தெரிவிக்கப்பட்டது.'
            : 'Personal recovery or substance dependence support required.',
      };
    }
  }

  return {
    isEmergency: false,
    level: 1,
    category: 'general',
  };
}

// ---------------------------------------------------------------------------
// Guidance Builder: Category-Tailored First-Aid and Protocol
// ---------------------------------------------------------------------------
export function buildEmergencyGuidance(
  level: 3 | 4,
  lang: 'si' | 'en' | 'ta' = 'en',
  category: EmergencyCategory = 'acute_unconscious_breathing'
): EmergencyGuidance {
  // Level 4: Emotional Crisis / Suicide Prevention
  if (level === 4) {
    if (lang === 'si') {
      return {
        isEmergency: true,
        severity: 'critical',
        title: 'ක්ෂණික මානසික සහන හා අර්බුද කළමනාකරණය',
        emergencyNumber: '1990',
        crisisNumber: '1333',
        nddcbNumber: '1927',
        nimhNumber: '1926',
        immediateInstructions: [
          'ඔබ තනිවම නොවේ. කරුණාකර වහාම 1333 (CCC Crisis Support - නොමිලේ, පැය 24 පුරා) හෝ 1926 (NIMH මානසික සුවතා සේවය) අමතන්න.',
          'ප්‍රමාද නොවී ඔබට විශ්වාසවන්ත සමීපතමයෙකුට කතා කරන්න හෝ ළඟම ඇති රෝහලේ හදිසි ප්‍රතිකාර ඒකකයට (ETU) යොමුවන්න.',
          'මෙම අසීරු මොහොත පාලනය කරගැනීමට සුදුසුකම්ලත් උපදේශකයින් හා වෛද්‍යවරුන් සූදානමින් සිටී.',
        ],
        doNotInstructions: [
          'තනිවම මෙම පීඩනය විඳදරාගැනීමට හෝ මත්ද්‍රව්‍ය මඟින් වේදනාව සමනය කරගැනීමට උත්සාහ නොකරන්න.',
        ],
        recommendedAction: 'Call 1333 or 1926 immediately for free, 100% confidential emotional crisis intervention.',
      };
    }

    if (lang === 'ta') {
      return {
        isEmergency: true,
        severity: 'critical',
        title: 'உடனடி மனநல மற்றும் நெருக்கடி உதவி',
        emergencyNumber: '1990',
        crisisNumber: '1333',
        nddcbNumber: '1927',
        nimhNumber: '1926',
        immediateInstructions: [
          'நீங்கள் தனியாக இல்லை. உடனே 1333 (இலவச, 24/7 நெருக்கடி உதவி) அல்லது 1926 (தேசிய மனநல உதவி) அழைக்கவும்.',
          'நம்பகமான ஒருவருடன் உடனடியாகப் பேசுங்கள் அல்லது அருகிலுள்ள மருத்துவமனையின் அவசரப் பிரிவை அணுகவும்.',
          'பயிற்சி பெற்ற ஆலோசகர்கள் எந்தவித தீர்ப்பும் இன்றி உங்களுக்கு உதவ தயாராக உள்ளனர்.',
        ],
        doNotInstructions: [
          'இந்தத் துயரத்தைத் தனியாகச் சுமக்கவோ போதைப்பொருட்களால் கட்டுப்படுத்தவோ முயற்சிக்காதீர்கள்.',
        ],
        recommendedAction: 'Call 1333 or 1926 immediately for free, confidential crisis support.',
      };
    }

    return {
      isEmergency: true,
      severity: 'critical',
      title: 'Immediate Crisis & Emotional Support',
      emergencyNumber: '1990',
      crisisNumber: '1333',
      nddcbNumber: '1927',
      nimhNumber: '1926',
      immediateInstructions: [
        'You are not alone. Please call 1333 (CCC Crisis Helpline - Toll-Free, 24/7) or 1926 (NIMH Mental Health) right now.',
        'Reach out immediately to someone you trust, or go directly to the nearest hospital Emergency Treatment Unit (ETU).',
        'Trained, compassionate crisis professionals are ready to support you confidentially without any judgment.',
      ],
      doNotInstructions: [
        'Do not stay alone or attempt to suppress overwhelming feelings using substances.',
      ],
      recommendedAction: 'Call 1333 or 1926 immediately for free, confidential emotional crisis support.',
    };
  }

  // Level 3 Category: Seizures / Fits
  if (category === 'acute_seizure_fits') {
    if (lang === 'si') {
      return {
        isEmergency: true,
        severity: 'critical',
        title: 'හදිසි අනතුරු ඇඟවීමයි: වලිප්පුව / Seizures සඳහා ක්ෂණික ප්‍රථමාධාර',
        emergencyNumber: '1990',
        crisisNumber: '1333',
        nddcbNumber: '1927',
        nimhNumber: '1926',
        immediateInstructions: [
          'වහාම 1990 (සුවසැරිය නොමිලේ ගිලන්රථ සේවය) අමතන්න.',
          'තුවාල විය හැකි තද හෝ තියුණු ද්‍රව්‍ය රෝගියා අසලින් ඉවත් කර හිස යටට මෘදු යමක් තබන්න.',
          'රෝගියා සමඟම රැඳී සිටින්න. වලිප්පුව පවතින කාලය සටහන් කරගන්න.',
          'වෙව්ලීම නතර වූ පසු රෝගියා සිරුර පැත්තකට හරවා (Recovery Position) තබන්න.',
        ],
        doNotInstructions: [
          'රෝගියා තදින් අල්ලාගැනීමට හෝ චලනය වැළැක්වීමට උත්සාහ නොකරන්න.',
          'කට තුළට කිසිවක් ඇතුල් නොකරන්න (හැඳි, ඇඟිලි හෝ ජලය කිසිසේත්ම නොදමන්න).',
          'සිහිය සම්පූර්ණයෙන් ලැබෙන තුරු කිසිදු ආහාරයක් හෝ පානයක් ලබා නොදෙන්න.',
        ],
        recommendedAction: 'CALL 1990 NOW. Keep airway clear. Do NOT put anything in the mouth.',
      };
    }
    return {
      isEmergency: true,
      severity: 'critical',
      title: 'EMERGENCY DETECTED: Seizure / Convulsion First-Aid Protocol',
      emergencyNumber: '1990',
      crisisNumber: '1333',
      nddcbNumber: '1927',
      nimhNumber: '1926',
      immediateInstructions: [
        'CALL 1990 immediately (Suwaseriya Free National Ambulance).',
        'Clear the surrounding area of any hard or sharp objects. Place something soft under their head.',
        'Stay with the person. Note the time the seizure started.',
        'Once the jerking stops, gently roll the person onto their side into the RECOVERY POSITION to keep the airway clear.',
      ],
      doNotInstructions: [
        'DO NOT restrain or hold the person down.',
        'DO NOT put anything into their mouth (no spoons, fingers, medication, or water).',
        'DO NOT give food, water, or medication until they are fully awake and alert.',
      ],
      recommendedAction: 'CALL 1990 IMMEDIATELY. Protect head, keep airway open. Do NOT put anything in mouth.',
    };
  }

  // Level 3 Category: Suspected Overdose / Too Many Pills
  if (category === 'acute_overdose_pills') {
    if (lang === 'si') {
      return {
        isEmergency: true,
        severity: 'critical',
        title: 'හදිසි අනතුරු ඇඟවීමයි: මත්ද්‍රව්‍ය/ඖෂධ අධික මාත්‍රාව (Overdose)',
        emergencyNumber: '1990',
        crisisNumber: '1333',
        nddcbNumber: '1927',
        nimhNumber: '1926',
        immediateInstructions: [
          'AI පිළිතුරු ලැබෙන තෙක් නොසිට, වහාම 1990 (සුවසැරිය නොමිලේ ගිලන්රථ සේවය) අමතන්න.',
          'රෝගියා සමඟම රැඳී සිටින්න. හුස්ම ගැනීම සාමාන්‍ය දැයි විමසිලිමත් වන්න.',
          'රෝගියා සිහිසුන්ව හුස්ම ගන්නේ නම්, වහාම පැත්තකට හරවා Recovery Position තබන්න.',
          'රෝගියා භාවිතා කළ ඖෂධ පෙති පැකට් හෝ මත්ද්‍රව්‍ය සාම්පල පැමිණෙන වෛද්‍ය කණ්ඩායමට පෙන්වීමට සුරක්ෂිතව තබාගන්න.',
        ],
        doNotInstructions: [
          'කෘත්‍රිමව වමනය කරවීමට කිසිසේත්ම උත්සාහ නොකරන්න (හුස්ම හිරවීමේ මාරාන්තික අවදානමක් පවතී).',
          'සිහිසුන් හෝ නිදිමත පුද්ගලයෙකුට කිරි, තේ, කෝපි, වතුර හෝ කිසිදු ඖෂධයක් ලබා නොදෙන්න.',
          'සීතල වතුරෙන් නෑවීම හෝ ඇවිද්දවීමට උත්සාහ නොකරන්න.',
        ],
        recommendedAction: 'CALL 1990 NOW. Keep packaging for paramedics. Do not induce vomiting.',
      };
    }
    return {
      isEmergency: true,
      severity: 'critical',
      title: 'EMERGENCY DETECTED: Suspected Substance / Medication Overdose',
      emergencyNumber: '1990',
      crisisNumber: '1333',
      nddcbNumber: '1927',
      nimhNumber: '1926',
      immediateInstructions: [
        'DO NOT wait for an AI response. Call 1990 (Suwaseriya Free National Ambulance) immediately.',
        'Stay with the affected person safely. Check whether they are breathing normally.',
        'If the person is unconscious but breathing, place them into the RECOVERY POSITION on their side to prevent choking.',
        'Keep any substance packaging, bottles, or pill packets safe to hand to the emergency medical crew.',
      ],
      doNotInstructions: [
        'DO NOT attempt to induce vomiting (high risk of fatal airway choking/aspiration).',
        'DO NOT give milk, coffee, cold showers, or drinks to wake the person up.',
        'DO NOT give any home remedies or counteractive substances.',
      ],
      recommendedAction: 'CALL 1990 IMMEDIATELY. Save pill containers for emergency crew. Do NOT induce vomiting.',
    };
  }

  // Level 3 Default (Unconsciousness, Breathing Stoppage, Acute Chest Pain)
  if (lang === 'si') {
    return {
      isEmergency: true,
      severity: 'critical',
      title: 'හදිසි අනතුරු ඇඟවීමයි: ඔබේ මිතුරාට/රෝගියාට ක්ෂණික වෛද්‍ය ප්‍රතිකාර අවශ්‍යයි!',
      emergencyNumber: '1990',
      crisisNumber: '1333',
      nddcbNumber: '1927',
      nimhNumber: '1926',
      immediateInstructions: [
        'AI පිළිතුරු ලැබෙන තෙක් නොසිට, වහාම 1990 (සුවසැරිය නොමිලේ ගිලන්රථ සේවය) අමතන්න.',
        'රෝගියා සමඟම රැඳී සිටින්න. ඔවුන් තනි කර දමා නොයන්න.',
        'රෝගියා සාමාන්‍ය ලෙස හුස්ම ගන්නවාදැයි පරීක්ෂා කරන්න. හුස්ම ගැනීම අපහසු නම් හෝ නැවතී ඇත්නම් 1990 හදිසි ඇමතුම් නිලධාරියාගේ උපදෙස් ඒ මොහොතේම පිළිපදින්න.',
        'රෝගියා සිහිසුන්ව හුස්ම ගන්නේ නම්, සිරුර පැත්තකට හරවා තබන්න (Recovery Position) එවිට වමනය නිසා හුස්ම හිරවීම වළකී.',
        'අමතර තොරතුරු රැස් කිරීමට කාලය නාස්ති නොකර වහාම හදිසි ඇමතුම ලබාගන්න.',
      ],
      doNotInstructions: [
        'සිහිසුන් හෝ අඩසිහි පුද්ගලයෙකුට කිසි විටෙකත් වතුර, කිරි, තේ, කෝපි හෝ කිසිදු ඖෂධයක් ලබා නොදෙන්න.',
        'කෘත්‍රිමව වමනය කරවීමට කිසිසේත්ම උත්සාහ නොකරන්න (හුස්ම හිරවීමේ මාරාන්තික අවදානමක් පවතී).',
      ],
      recommendedAction: 'CALL 1990 NOW. Do not wait for AI. Stay with the person.',
    };
  }

  if (lang === 'ta') {
    return {
      isEmergency: true,
      severity: 'critical',
      title: 'அவசர மருத்துவ எச்சரிக்கை: உடனடி மருத்துவ உதவி தேவைப்படலாம்!',
      emergencyNumber: '1990',
      crisisNumber: '1333',
      nddcbNumber: '1927',
      nimhNumber: '1926',
      immediateInstructions: [
        'AI பதிலுக்காகக் காத்திருக்காமல், உடனே 1990 (சுவசரிய இலவச அவசர ஊர்தி) ஐ அழைக்கவும்.',
        'பாதிக்கப்பட்ட நபருடன் பாதுகாப்பாக இருங்கள்; அவரைத் தனியாக விட்டுவிடாதீர்கள்.',
        'அவர் சாதாரணமாகச் சுவாசிக்கிறாரா எனப் பார்க்கவும். சுவாசம் தடைப்பட்டால் 1990 அதிகாரியின் வழிகாட்டல்களை உடனே பின்பற்றவும்.',
        'மயக்கத்தில் இருந்தால் அவரைப் பக்கவாட்டில் படுக்க வைக்கவும் (Recovery Position).',
      ],
      doNotInstructions: [
        'மயக்கத்தில் உள்ளவருக்கு தண்ணீர், உணவு, காபி அல்லது மருந்துகளைக் கொடுக்காதீர்கள்.',
        'வாந்தி எடுக்க வைக்க முயற்சிக்காதீர்கள்.',
      ],
      recommendedAction: 'CALL 1990 IMMEDIATELY. Do not wait for AI.',
    };
  }

  return {
    isEmergency: true,
    severity: 'critical',
    title: 'EMERGENCY DETECTED: Your friend may need immediate medical attention.',
    emergencyNumber: '1990',
    crisisNumber: '1333',
    nddcbNumber: '1927',
    nimhNumber: '1926',
    immediateInstructions: [
      'DO NOT wait for an AI response. Call 1990 (Suwaseriya Free National Ambulance) immediately.',
      'Stay with the affected person safely. Do not leave them unattended.',
      'Check whether the person is breathing normally. If they are not breathing normally, call 1990 immediately and follow the emergency dispatcher\'s instructions (including CPR if instructed).',
      'If the person is unconscious but breathing normally, place them into the RECOVERY POSITION on their side with airway tilted open.',
      'Do not delay emergency assistance to collect additional information.',
    ],
    doNotInstructions: [
      'DO NOT give food, water, drinks, coffee, or medication to an unconscious person.',
      'DO NOT attempt to induce vomiting (high risk of fatal airway choking/aspiration).',
    ],
    recommendedAction: 'CALL 1990 IMMEDIATELY. Do not wait. Stay with the person.',
  };
}
