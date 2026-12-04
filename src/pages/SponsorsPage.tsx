import React from 'react';
import { useTranslation } from 'react-i18next';

export const SponsorsPage: React.FC = () => {
  const { t } = useTranslation();

  return (
    <div className="flex min-h-[55vh] items-center justify-center px-4 py-12">
      <section className="w-full max-w-xl rounded-3xl border border-gold/20 bg-charcoal/50 px-6 py-12 text-center sm:px-10 sm:py-16">
        <h1 className="font-heading text-3xl font-bold text-ivory sm:text-4xl">
          {t('nav.sponsors')}
        </h1>
        <p className="mt-4 text-sm font-semibold uppercase tracking-[0.2em] text-gold">
          {t('sponsors.comingSoon')}
        </p>
      </section>
    </div>
  );
};
