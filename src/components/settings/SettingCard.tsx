import type { ReactNode } from 'react';
import { cn } from '@/utils/cn';

interface SettingCardProps {
  title: string;
  description?: string;
  icon?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  className?: string;
}

export function SettingCard({ title, description, icon, children, footer, className }: SettingCardProps) {
  return (
    <section className={cn('surface-card overflow-hidden', className)}>
      <div className="border-b border-line px-5 py-4 sm:px-6">
        <div className="flex items-start gap-3">
          {icon && (
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-brand/10 bg-gradient-to-br from-brand/15 to-accent/10 text-brand">
              {icon}
            </span>
          )}
          <div>
            <h2 className="text-sm font-bold text-ink">{title}</h2>
            {description && <p className="mt-0.5 text-xs leading-relaxed text-muted">{description}</p>}
          </div>
        </div>
      </div>
      <div className="px-5 py-4 sm:px-6">{children}</div>
      {footer && <div className="border-t border-line bg-canvas/40 px-5 py-3.5 sm:px-6">{footer}</div>}
    </section>
  );
}
