import { Globe2, Users } from 'lucide-react';
import type { PostVisibility } from '@/types/post';
import { cn } from '@/utils/cn';

interface AudiencePickerProps {
  value: PostVisibility;
  onChange: (value: PostVisibility) => void;
  disabled?: boolean;
}

const options: Array<{
  value: PostVisibility;
  label: string;
  description: string;
  icon: typeof Globe2;
}> = [
  {
    value: 'public',
    label: 'Everyone',
    description: 'Anyone on SOCIALY',
    icon: Globe2,
  },
  {
    value: 'followers',
    label: 'Followers',
    description: 'Only people who follow you',
    icon: Users,
  },
];

export function AudiencePicker({ value, onChange, disabled = false }: AudiencePickerProps) {
  return (
    <div>
      <p className="field-label">Audience</p>
      <div className="grid grid-cols-2 gap-2">
        {options.map((option) => {
          const Icon = option.icon;
          const selected = value === option.value;
          return (
            <button
              key={option.value}
              type="button"
              onClick={() => onChange(option.value)}
              disabled={disabled}
              aria-pressed={selected}
              className={cn(
                'flex items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand/20 disabled:cursor-not-allowed disabled:opacity-60',
                selected
                  ? 'border-brand bg-brand/10 text-brand'
                  : 'border-line bg-surface text-muted hover:border-brand/40 hover:text-ink',
              )}
            >
              <Icon className={cn('h-4 w-4 shrink-0', selected ? 'text-brand' : 'text-muted')} />
              <span className="min-w-0">
                <span className="block truncate text-[11px] font-bold">{option.label}</span>
                <span className="block truncate text-[9px] font-medium text-muted">
                  {option.description}
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
