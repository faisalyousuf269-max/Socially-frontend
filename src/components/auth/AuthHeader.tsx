import type { ReactNode } from 'react';

interface AuthHeaderProps {
  eyebrow?: string;
  title: string;
  description: ReactNode;
}

export function AuthHeader({ eyebrow, title, description }: AuthHeaderProps) {
  return (
    <div className="mb-7">
      {eyebrow && (
        <p className="mb-3 flex items-center gap-2.5 text-[10px] font-extrabold uppercase tracking-[0.22em] text-brand-deep dark:text-brand">
          <span className="h-px w-6 bg-gradient-to-r from-brand to-brand/30" aria-hidden="true" />
          {eyebrow}
        </p>
      )}
      <h1 className="auth-title font-display text-ink">{title}</h1>
      <p className="mt-2.5 max-w-prose text-[13px] leading-relaxed text-muted">{description}</p>
    </div>
  );
}
