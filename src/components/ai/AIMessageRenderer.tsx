import React from 'react';
import ReactMarkdown, { Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { isSafeMarkdownUrl } from './safeMarkdownUrl';

const components: Components = {
  h1: ({ children }) => (
    <h1 className="mb-3 mt-5 text-lg font-bold font-heading text-ivory first:mt-0">{children}</h1>
  ),
  h2: ({ children }) => (
    <h2 className="mb-2 mt-5 text-base font-bold font-heading text-ivory first:mt-0">{children}</h2>
  ),
  h3: ({ children }) => (
    <h3 className="mb-2 mt-4 text-sm font-bold text-ivory">{children}</h3>
  ),
  p: ({ children }) => <p className="my-2 leading-7 first:mt-0 last:mb-0">{children}</p>,
  ul: ({ children }) => <ul className="my-3 list-disc space-y-1.5 pl-5 marker:text-gold">{children}</ul>,
  ol: ({ children }) => <ol className="my-3 list-decimal space-y-1.5 pl-5 marker:font-semibold marker:text-gold">{children}</ol>,
  li: ({ children }) => <li className="pl-1 leading-6">{children}</li>,
  blockquote: ({ children }) => (
    <blockquote className="my-3 border-l-2 border-gold/60 pl-3 text-ivory/75">{children}</blockquote>
  ),
  strong: ({ children }) => <strong className="font-bold text-ivory">{children}</strong>,
  em: ({ children }) => <em className="italic">{children}</em>,
  code: ({ children, className }) =>
    className ? (
      <code className="block overflow-x-auto rounded-lg bg-midnight/80 p-3 font-mono text-xs text-ivory">
        {children}
      </code>
    ) : (
      <code className="rounded bg-midnight/70 px-1 py-0.5 font-mono text-[0.9em] text-gold">
        {children}
      </code>
    ),
  pre: ({ children }) => <pre className="my-3 max-w-full overflow-x-auto">{children}</pre>,
  a: ({ href, children }) => {
    if (!href || !isSafeMarkdownUrl(href)) {
      return <span>{children}</span>;
    }

    const isExternal = href.startsWith('http://') || href.startsWith('https://');
    return (
      <a
        href={href}
        className="break-all font-medium text-gold underline underline-offset-2 hover:text-champagne"
        target={isExternal ? '_blank' : undefined}
        rel={isExternal ? 'noopener noreferrer' : undefined}
      >
        {children}
      </a>
    );
  },
  img: ({ alt }) => <span>{alt}</span>,
  hr: () => <hr className="my-4 border-charcoal-light" />,
};

interface AIMessageRendererProps {
  content: string;
}

export const AIMessageRenderer: React.FC<AIMessageRendererProps> = ({ content }) => (
  <div className="min-w-0 select-text break-words text-sm leading-7 [overflow-wrap:anywhere] [&>*:first-child]:mt-0 [&>*:last-child]:mb-0">
    <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
      {content}
    </ReactMarkdown>
  </div>
);
