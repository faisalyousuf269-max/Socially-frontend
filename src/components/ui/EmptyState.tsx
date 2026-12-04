import type { ReactNode } from 'react';
import { cn } from '@/utils/cn';

interface EmptyStateProps {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}

export function EmptyState({ icon, title, description, action, className }: EmptyStateProps) {
  return (
    <div
      className={cn(
        'relative flex flex-col items-center justify-center overflow-hidden rounded-[20px] border border-dashed border-line-strong/80 bg-elevated/50 px-6 py-14 text-center',
        className,
      )}
    >
      <div
        className="pointer-events-none absolute inset-x-16 top-0 h-px bg-gradient-to-r from-transparent via-brand/45 to-transparent"
        aria-hidden="true"
      />
      {icon && (
        <div className="relative mb-5 flex h-12 w-12 items-center justify-center rounded-[14px] border border-brand/25 bg-brand/[0.09] text-brand-deep dark:text-brand">
          <span
            className="absolute inset-[3px] rounded-[11px] border border-brand/10"
            aria-hidden="true"
          />
          <span className="relative">{icon}</span>
        </div>
      )}
      <h2 className="font-display text-[23px] leading-tight text-ink">{title}</h2>
      {description && (
        <p className="mt-2 max-w-sm text-[12.5px] leading-relaxed text-muted">{description}</p>
      )}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}
