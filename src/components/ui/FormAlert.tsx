import type { ReactNode } from 'react';
import { CircleAlert, CircleCheck, Info } from 'lucide-react';
import { cn } from '@/utils/cn';

interface FormAlertProps {
  variant?: 'error' | 'success' | 'info';
  title?: string;
  children: ReactNode;
  className?: string;
}

const styles = {
  error: 'border-danger/20 bg-danger/[0.07] text-danger',
  success: 'border-success/20 bg-success/[0.07] text-success',
  info: 'border-accent/20 bg-accent/[0.07] text-accent',
};

const icons = {
  error: CircleAlert,
  success: CircleCheck,
  info: Info,
};

export function FormAlert({ variant = 'error', title, children, className }: FormAlertProps) {
  const Icon = icons[variant];
  return (
    <div
      className={cn(
        'flex items-start gap-2.5 rounded-2xl border px-3.5 py-3 shadow-soft backdrop-blur-xl',
        styles[variant],
        className,
      )}
      role={variant === 'error' ? 'alert' : 'status'}
    >
      <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      <div className="min-w-0 text-[12px] leading-relaxed">
        {title && <p className="font-bold">{title}</p>}
        <div className={cn(title && 'mt-0.5 opacity-90')}>{children}</div>
      </div>
    </div>
  );
}
