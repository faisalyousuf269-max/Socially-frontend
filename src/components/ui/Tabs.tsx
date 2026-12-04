import type { ReactNode } from 'react';
import { cn } from '@/utils/cn';

export interface TabItem<T extends string> {
  value: T;
  label: string;
  icon?: ReactNode;
  count?: number;
}

interface TabsProps<T extends string> {
  items: TabItem<T>[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
  ariaLabel: string;
}

/**
 * Segmented control. The active segment is raised paper, not a gold fill —
 * gold is reserved for primary actions and the active navigation rail.
 */
export function Tabs<T extends string>({ items, value, onChange, className, ariaLabel }: TabsProps<T>) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={cn(
        'hide-scrollbar flex gap-0.5 overflow-x-auto rounded-[13px] border border-line/80 bg-surface/55 p-1 dark:bg-white/[0.03]',
        className,
      )}
    >
      {items.map((item) => {
        const active = item.value === value;
        return (
          <button
            key={item.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(item.value)}
            className={cn(
              'inline-flex min-h-[34px] flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-[9px] px-3 py-1.5 text-[12.5px] font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-brand/25',
              active
                ? 'bg-elevated text-ink shadow-[0_1px_2px_rgb(var(--shadow-key)/0.08)] ring-1 ring-line/80'
                : 'text-muted hover:bg-ink/[0.035] hover:text-ink dark:hover:bg-white/[0.045]',
            )}
          >
            {active && (
              <span className="h-1 w-1 rounded-full bg-brand" aria-hidden="true" />
            )}
            {item.icon}
            {item.label}
            {typeof item.count === 'number' && (
              <span
                className={cn(
                  'rounded-[5px] px-1.5 py-0.5 text-[9.5px] font-bold tabular-nums',
                  active ? 'bg-brand/[0.14] text-brand-deep dark:text-brand' : 'bg-ink/[0.05] text-muted dark:bg-white/[0.07]',
                )}
              >
                {item.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
