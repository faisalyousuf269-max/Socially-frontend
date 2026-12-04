import { forwardRef, type ButtonHTMLAttributes } from 'react';
import { cn } from '@/utils/cn';

interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  label: string;
  active?: boolean;
  size?: 'sm' | 'md';
}

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  { label, active = false, size = 'md', className, children, type = 'button', ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      aria-label={label}
      title={label}
      aria-pressed={props['aria-pressed']}
      className={cn(
        'inline-flex items-center justify-center rounded-full transition-all duration-200 ease-out focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-brand/30 disabled:cursor-not-allowed disabled:opacity-45',
        size === 'md' ? 'h-9 w-9' : 'h-8 w-8',
        active
          ? 'bg-brand/[0.14] text-brand-deep ring-1 ring-inset ring-brand/25 dark:text-brand'
          : 'text-muted hover:bg-ink/[0.05] hover:text-ink active:scale-[0.96] dark:hover:bg-white/[0.06]',
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
});
