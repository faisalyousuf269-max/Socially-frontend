import type { ReactNode } from 'react';
import { fullNumber } from '@/utils/format';
import { cn } from '@/utils/cn';

interface AdminStatCardProps {
  label: string;
  value: number;
  icon: ReactNode;
  hint?: string;
  className?: string;
}

export function AdminStatCard({ label, value, icon, hint, className }: AdminStatCardProps) {
  return (
    <div className={cn('surface-card p-5', className)}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-muted">{label}</p>
          <p className="mt-2 text-2xl font-extrabold tracking-tight text-ink">{fullNumber(value)}</p>
        </div>
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-brand/10 bg-gradient-to-br from-brand/15 to-accent/10 text-brand">
          {icon}
        </span>
      </div>
      {hint && <p className="mt-3 text-[11px] leading-relaxed text-muted">{hint}</p>}
    </div>
  );
}
