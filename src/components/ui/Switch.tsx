import { useId } from 'react';
import { cn } from '@/utils/cn';

interface SwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  description?: string;
  disabled?: boolean;
  loading?: boolean;
}

export function Switch({ checked, onChange, label, description, disabled, loading }: SwitchProps) {
  const id = useId();

  return (
    <div className="flex items-start justify-between gap-5 py-3.5">
      <div className="min-w-0">
        <label htmlFor={id} className="cursor-pointer text-[13px] font-semibold text-ink">
          {label}
        </label>
        {description && (
          <p className="mt-1 text-[11.5px] leading-relaxed text-muted">{description}</p>
        )}
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        disabled={disabled || loading}
        onClick={() => onChange(!checked)}
        className={cn(
          'relative mt-0.5 inline-flex h-[23px] w-[40px] shrink-0 items-center rounded-full transition-all duration-200 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-brand/30 disabled:cursor-not-allowed disabled:opacity-50',
          checked
            ? 'border border-[#b28b4e]/50 bg-[linear-gradient(180deg,#e3ca98,#c9a56a)] shadow-[inset_0_1px_0_rgb(255_255_255/0.45)]'
            : 'border border-line-strong/70 bg-surface shadow-[inset_0_1px_2px_rgb(var(--shadow-key)/0.08)]',
        )}
      >
        <span
          className={cn(
            'inline-block h-[17px] w-[17px] transform rounded-full bg-white shadow-[0_1px_3px_rgb(var(--shadow-key)/0.28)] transition-transform duration-200 ease-out',
            checked ? 'translate-x-[20px]' : 'translate-x-[3px]',
            loading && 'animate-pulse',
          )}
        />
      </button>
    </div>
  );
}
