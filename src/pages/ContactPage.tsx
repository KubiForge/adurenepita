import React, { useState } from 'react';
import { Mail, Send } from 'lucide-react';
import { CONTACT_INFO } from '../config/contactInfo';

interface ContactMessage {
  name: string;
  email: string;
  subject: string;
  message: string;
}

const INITIAL_MESSAGE: ContactMessage = {
  name: '',
  email: '',
  subject: '',
  message: '',
};

export const ContactPage: React.FC = () => {
  const [message, setMessage] = useState(INITIAL_MESSAGE);
  const [draftNotice, setDraftNotice] = useState('');

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const body = [
      `Name: ${message.name.trim()}`,
      `Email: ${message.email.trim()}`,
      '',
      message.message.trim(),
    ].join('\n');

    window.location.href = `mailto:${CONTACT_INFO.project.email}?subject=${encodeURIComponent(message.subject.trim())}&body=${encodeURIComponent(body)}`;
    setDraftNotice('Your email app should open with this message. Review the draft and press Send.');
  };

  return (
    <div className="mx-auto grid w-full max-w-7xl grid-cols-1 gap-6 px-4 py-8 sm:gap-8 sm:px-6 sm:py-12 lg:grid-cols-[0.8fr_1.2fr] lg:px-8">
      <section className="flex min-w-0 flex-col justify-between rounded-2xl border border-gold/20 bg-gradient-to-br from-charcoal/80 to-midnight p-5 sm:rounded-3xl sm:p-8 lg:p-10">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-gold">Get in touch</span>
          <h1 className="mt-2 break-words font-heading text-3xl font-bold text-ivory sm:text-4xl">
            Contact us
          </h1>
          <p className="mt-3 max-w-lg text-sm leading-6 text-ivory/65">
            Send a question, share feedback, or get in touch with the Beyond the Darkness team.
          </p>
        </div>

        <div className="mt-8 rounded-xl border border-ivory/10 bg-midnight/60 p-4 sm:p-5">
          <p className="text-xs font-semibold text-ivory/60">Official email</p>
          <a
            href={`mailto:${CONTACT_INFO.project.email}`}
            className="mt-2 inline-flex max-w-full items-start gap-2 break-all text-sm font-semibold text-champagne underline decoration-gold/40 underline-offset-4"
          >
            <Mail className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            {CONTACT_INFO.project.email}
          </a>
        </div>
      </section>

      <form onSubmit={handleSubmit} className="min-w-0 rounded-2xl border border-charcoal-light bg-charcoal/50 p-5 sm:rounded-3xl sm:p-8 lg:p-10">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="min-w-0 text-xs font-semibold text-ivory/75">
            Your name
            <input
              autoComplete="name"
              required
              maxLength={100}
              value={message.name}
              onChange={(event) => setMessage((current) => ({ ...current, name: event.currentTarget.value }))}
              className="mt-2 min-h-11 w-full min-w-0 rounded-xl border border-charcoal-light bg-midnight px-3 text-sm text-ivory placeholder:text-ivory/35 focus:border-gold focus:outline-none"
              placeholder="Name"
            />
          </label>
          <label className="min-w-0 text-xs font-semibold text-ivory/75">
            Email address
            <input
              autoComplete="email"
              type="email"
              required
              maxLength={160}
              value={message.email}
              onChange={(event) => setMessage((current) => ({ ...current, email: event.currentTarget.value }))}
              className="mt-2 min-h-11 w-full min-w-0 rounded-xl border border-charcoal-light bg-midnight px-3 text-sm text-ivory placeholder:text-ivory/35 focus:border-gold focus:outline-none"
              placeholder="you@example.com"
            />
          </label>
          <label className="min-w-0 text-xs font-semibold text-ivory/75 sm:col-span-2">
            Subject
            <input
              required
              maxLength={140}
              value={message.subject}
              onChange={(event) => setMessage((current) => ({ ...current, subject: event.currentTarget.value }))}
              className="mt-2 min-h-11 w-full min-w-0 rounded-xl border border-charcoal-light bg-midnight px-3 text-sm text-ivory placeholder:text-ivory/35 focus:border-gold focus:outline-none"
              placeholder="How can we help?"
            />
          </label>
          <label className="text-xs font-semibold text-ivory/75 sm:col-span-2">
            Message
            <textarea
              required
              rows={7}
              maxLength={4000}
              value={message.message}
              onChange={(event) => setMessage((current) => ({ ...current, message: event.currentTarget.value }))}
              className="mt-2 min-h-40 w-full resize-y rounded-xl border border-charcoal-light bg-midnight px-3 py-3 text-sm leading-6 text-ivory placeholder:text-ivory/35 focus:border-gold focus:outline-none"
              placeholder="Write your message here."
            />
          </label>
        </div>

        <p id="contact-form-note" className="mt-4 text-xs leading-5 text-ivory/50">
          This opens your email app with a prepared draft. Review it and press Send to contact us.
        </p>
        <button type="submit" className="btn-gold mt-5 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-xs font-bold sm:w-auto">
          <Send className="h-4 w-4" aria-hidden="true" />
          Send message
        </button>
        {draftNotice && <p role="status" className="mt-3 text-xs leading-5 text-emerald-700">{draftNotice}</p>}
      </form>
    </div>
  );
};
