import { SupportContact } from '../types/chat';

const SUPPORT_CONTACTS: Record<SupportContact['id'], SupportContact> = {
  'sri-lanka-police': {
    id: 'sri-lanka-police',
    organization: 'Sri Lanka Police',
    description:
      'Official police services directory. Call 119 for immediate emergencies only; for non-emergency cybercrime reporting, check the official directory or contact a local police station.',
    telephone: [{ label: 'Emergency only', value: '119' }],
    website: 'https://police.lk/emergency-services/',
  },
  'women-in-need': {
    id: 'women-in-need',
    organization: 'Women In Need (WIN)',
    description: 'Support for women and girls affected by sexual and gender-based violence.',
    telephone: [
      { label: 'Telephone', value: '+94 11 267 1411' },
      { label: 'Telephone', value: '+94 11 267 1401' },
    ],
    email: 'connect@winsl.net',
    website: 'https://www.winsl.net/contact-us/',
  },
  'national-child-protection-authority': {
    id: 'national-child-protection-authority',
    organization: 'National Child Protection Authority',
    description:
      'Official Sri Lankan authority for child protection information and services. Contact details and reporting guidance are available on its official website.',
    website: 'https://childprotection.gov.lk/en/',
  },
};

const POLICE_RELEVANCE =
  /\b(cybercrime|cyber crime|cyber[- ]?bully(?:ing)?|police|report(?:ing)? (?:this|it|abuse|crime)|harass(?:ment|ed)?|cyberstalk(?:ing)?|stalk(?:ing|er)?|sextortion|blackmail(?:ed|ing)?|impersonat(?:ion|ing|ed)?|private (?:photo|image|picture)|intimate (?:photo|image)|fake profile|online abuse|doxx?ing)\b/i;
const WOMEN_SUPPORT_RELEVANCE =
  /\b(women|woman|girl|sexual(?:ly)?|intimate|sextortion|partner abuse|gender[- ]based|private (?:photo|image|picture))\b/i;
const CHILD_SUPPORT_RELEVANCE =
  /\b(child|children|minor|underage|school(?:child| student)?|my son|my daughter)\b/i;

export function getRelevantSupportContacts(message: string): SupportContact[] {
  const contacts: SupportContact[] = [];

  if (POLICE_RELEVANCE.test(message)) {
    contacts.push(SUPPORT_CONTACTS['sri-lanka-police']);
  }
  if (WOMEN_SUPPORT_RELEVANCE.test(message)) {
    contacts.push(SUPPORT_CONTACTS['women-in-need']);
  }
  if (CHILD_SUPPORT_RELEVANCE.test(message)) {
    contacts.push(SUPPORT_CONTACTS['national-child-protection-authority']);
  }

  return contacts;
}
