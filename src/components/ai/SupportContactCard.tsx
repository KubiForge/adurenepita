import React, { useState } from 'react';
import { ExternalLink, Mail, Phone, Copy, Check } from 'lucide-react';
import { SupportContact } from '../../types/chat';

interface SupportContactCardProps {
  contact: SupportContact;
}

export const SupportContactCard: React.FC<SupportContactCardProps> = ({ contact }) => {
  const [copyStatus, setCopyStatus] = useState('');
  const websiteUrl = (() => {
    try {
      const url = new URL(contact.website);
      return url.protocol === 'https:' ? url.toString() : null;
    } catch {
      return null;
    }
  })();

  const handleCopy = async () => {
    const details = [
      contact.organization,
      ...(contact.telephone || []).map(({ label, value }) => `${label}: ${value}`),
      contact.email ? `Email: ${contact.email}` : '',
      websiteUrl ? `Website: ${websiteUrl}` : '',
    ].filter(Boolean).join('\n');

    try {
      await navigator.clipboard.writeText(details);
      setCopyStatus('Contact details copied.');
    } catch {
      setCopyStatus('Could not copy. Select and copy the contact details instead.');
    }
  };

  return (
    <section
      aria-label={`${contact.organization} contact details`}
      className="my-3 rounded-xl border border-gold/25 bg-midnight/70 p-3.5 text-xs sm:p-4"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="font-heading text-sm font-bold text-ivory">{contact.organization}</h3>
          <p className="mt-1 leading-5 text-ivory/70">{contact.description}</p>
        </div>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-lg border border-charcoal-light px-2.5 text-ivory/80 hover:border-gold/50 hover:text-gold"
          aria-label={`Copy ${contact.organization} contact details`}
        >
          {copyStatus.startsWith('Contact details copied') ? (
            <Check className="h-3.5 w-3.5" />
          ) : (
            <Copy className="h-3.5 w-3.5" />
          )}
          <span>Copy</span>
        </button>
      </div>

      <div className="mt-3 space-y-2 border-t border-charcoal-light/70 pt-3">
        {contact.telephone?.map(({ label, value }, index) => (
          <div key={`${value}-${index}`} className="flex items-center gap-2">
            <Phone className="h-3.5 w-3.5 shrink-0 text-gold" />
            <span className="text-ivory/60">{label}:</span>
            <a className="font-semibold text-gold underline underline-offset-2" href={`tel:${value.replace(/[^\d+]/g, '')}`}>
              {value}
            </a>
          </div>
        ))}
        {contact.email && (
          <div className="flex min-w-0 items-center gap-2">
            <Mail className="h-3.5 w-3.5 shrink-0 text-gold" />
            <span className="text-ivory/60">Email:</span>
            <a className="break-all font-semibold text-gold underline underline-offset-2" href={`mailto:${contact.email}`}>
              {contact.email}
            </a>
          </div>
        )}
        {websiteUrl && (
          <div className="flex min-w-0 items-center gap-2">
            <ExternalLink className="h-3.5 w-3.5 shrink-0 text-gold" />
            <span className="text-ivory/60">Official website:</span>
            <a
              className="break-all font-semibold text-gold underline underline-offset-2"
              href={websiteUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              Visit website
            </a>
          </div>
        )}
      </div>
      <p className="mt-2 min-h-4 text-[10px] text-ivory/55" aria-live="polite">{copyStatus}</p>
    </section>
  );
};
