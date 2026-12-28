import React from 'react';

interface LogoPlaceholderProps {
  label: string;
  category?: string;
  src?: string;
  surface?: 'dark' | 'light';
  className?: string;
  compact?: boolean;
  showcase?: boolean;
}

export const LogoPlaceholder: React.FC<LogoPlaceholderProps> = ({
  label,
  category = 'Official logo',
  src,
  surface = 'light',
  className = '',
  compact = false,
  showcase = false,
}) => (
  <div
    className={`flex ${compact ? 'min-h-16 p-2' : showcase ? 'min-h-24 p-2.5' : 'min-h-36 p-5'} flex-col items-center justify-center overflow-hidden rounded-2xl border border-dashed border-gold/30 bg-midnight/75 text-center transition-colors duration-300 hover:border-gold/60 ${className}`}
    role={src ? undefined : 'img'}
    aria-label={src ? undefined : `${label} logo placeholder`}
  >
    {src ? (
      <div
        className={`flex w-full items-center justify-center overflow-hidden rounded-xl border p-2 ${
          surface === 'dark'
            ? 'border-white/10 bg-[#252831]'
            : 'border-charcoal-light/70 bg-white shadow-sm'
        } ${compact ? 'h-12' : showcase ? 'h-20 sm:h-24' : 'h-32 sm:h-36'}`}
      >
        <img
          src={src}
          alt={`${label} logo`}
          loading="lazy"
          decoding="async"
          className={`${compact ? 'h-8' : showcase ? 'h-16 sm:h-20' : 'h-28 sm:h-32'} w-full object-contain`}
        />
      </div>
    ) : (
      <>
        <span className={`font-semibold uppercase tracking-[0.16em] text-gold/70 ${compact ? 'text-[6px]' : showcase ? 'text-[7px]' : 'text-[9px]'}`}>{category}</span>
        <span className={`font-heading font-semibold leading-tight text-ivory ${compact ? 'mt-1 text-[9px]' : showcase ? 'mt-1.5 text-[10px]' : 'mt-2 text-lg'}`}>{label}</span>
        {!compact && <span className={`mt-1.5 uppercase tracking-wider text-ivory/35 ${showcase ? 'text-[6px]' : 'text-[9px]'}`}>Placeholder · official artwork pending</span>}
      </>
    )}
  </div>
);
