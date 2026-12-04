import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '@/utils/cn';

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'outline';
type ButtonSize = 'sm' | 'md' | 'lg' | 'icon';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
  fullWidth?: boolean;
}

const variantStyles: Record<ButtonVariant, string> = {
  primary:
    'relative isolate overflow-hidden border border-[#b28b4e]/45 bg-[linear-gradient(180deg,#efdcb2_0%,#dcc08a_44%,#c8a368_100%)] text-[#1f180c] shadow-[inset_0_1px_0_rgb(255_255_255/0.5),0_1px_2px_rgb(24_35_42/0.12),0_12px_26px_-16px_rgb(178_139_78/0.65)] hover:-translate-y-px hover:shadow-[inset_0_1px_0_rgb(255_255_255/0.6),0_2px_4px_rgb(24_35_42/0.1),0_16px_32px_-16px_rgb(178_139_78/0.7)] hover:brightness-[1.025] active:translate-y-0 active:brightness-[0.97] active:shadow-[inset_0_2px_4px_rgb(90_66_28/0.22)] disabled:translate-y-0 disabled:opacity-55 disabled:shadow-none disabled:hover:brightness-100',
  secondary:
    'border border-line-strong/80 bg-[linear-gradient(180deg,rgb(var(--elevated)),rgb(var(--elevated-2)))] text-ink shadow-soft hover:-translate-y-px hover:border-brand/40 hover:shadow-[0_2px_4px_rgb(var(--shadow-key)/0.05),0_14px_28px_-22px_rgb(var(--shadow-key)/0.4)] active:translate-y-0 active:bg-elevated-2 disabled:translate-y-0 disabled:opacity-55',
  ghost:
    'border border-transparent text-ink-soft hover:bg-ink/[0.05] hover:text-ink active:bg-ink/[0.08] disabled:opacity-50 dark:hover:bg-white/[0.06] dark:active:bg-white/[0.09]',
  danger:
    'border border-[#8a2f2f]/60 bg-[linear-gradient(180deg,#b55050,#9d3b3b)] text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.18),0_12px_26px_-16px_rgb(138_47_47/0.6)] hover:-translate-y-px hover:bg-[linear-gradient(180deg,#a94747,#8f3232)] active:translate-y-0 disabled:translate-y-0 disabled:opacity-55',
  outline:
    'border border-line-strong bg-transparent text-ink hover:-translate-y-px hover:border-brand/55 hover:bg-brand/[0.055] hover:text-brand-deep active:translate-y-0 active:bg-brand/[0.09] disabled:translate-y-0 disabled:opacity-55 dark:hover:text-brand',
};

const sizeStyles: Record<ButtonSize, string> = {
  sm: 'h-8 rounded-[9px] px-3 text-[12px] tracking-[-0.005em]',
  md: 'h-[38px] rounded-[10px] px-4 text-[13px] tracking-[-0.005em]',
  lg: 'h-11 rounded-xl px-5 text-[13.5px] tracking-[-0.01em]',
  icon: 'h-9 w-9 rounded-full',
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    className,
    variant = 'primary',
    size = 'md',
    loading = false,
    leftIcon,
    rightIcon,
    fullWidth,
    children,
    disabled,
    type = 'button',
    ...props
  },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      className={cn(
        'inline-flex select-none items-center justify-center gap-2 whitespace-nowrap font-bold transition-all duration-200 ease-out focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-brand/30 focus-visible:ring-offset-2 focus-visible:ring-offset-canvas disabled:cursor-not-allowed',
        variantStyles[variant],
        sizeStyles[size],
        fullWidth && 'w-full',
        className,
      )}
      {...props}
    >
      {loading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : leftIcon}
      {children}
      {!loading && rightIcon}
    </button>
  );
});
