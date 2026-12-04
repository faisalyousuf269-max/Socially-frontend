import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '@/utils/cn';

interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: 'default' | 'brand' | 'success' | 'danger' | 'outline' | 'accent';
  size?: 'sm' | 'md';
  children: ReactNode;
}

const variants = {
  default: 'border-line-strong/60 bg-surface/70 text-muted',
  brand:
    'border-brand/30 bg-brand/[0.12] text-brand-deep dark:text-brand',
  accent: 'border-accent/25 bg-accent/[0.11] text-accent-deep dark:text-accent',
  success: 'border-success/25 bg-success/[0.1] text-success',
  danger: 'border-danger/25 bg-danger/[0.1] text-danger',
  outline: 'border-line-strong bg-transparent text-muted',
};

export function Badge({ variant = 'default', size = 'sm', className, children, ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 whitespace-nowrap rounded-[6px] border font-bold uppercase tracking-[0.08em]',
        size === 'sm' ? 'px-1.5 py-[3px] text-[9px]' : 'px-2 py-1 text-[10px]',
        variants[variant],
        className,
      )}
      {...props}
    >
      {children}
    </span>
  );
}
