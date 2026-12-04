import { PlugZap } from 'lucide-react';
import { Button } from '@/components/ui/Button';

interface UnavailableNoticeProps {
  title?: string;
  description?: string;
  onRetry?: () => void;
}

export function UnavailableNotice({
  title = 'This setting is not available yet',
  description,
  onRetry,
}: UnavailableNoticeProps) {
  return (
    <div className="surface-soft border-dashed px-5 py-7 text-center">
      <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-brand/10 text-brand">
        <PlugZap className="h-5 w-5" />
      </span>
      <p className="mt-3 text-sm font-bold text-ink">{title}</p>
      <p className="mx-auto mt-1 max-w-sm text-xs leading-relaxed text-muted">
        {description ?? 'This option is not ready just yet. Check back soon.'}
      </p>
      {onRetry && (
        <div className="mt-4">
          <Button variant="outline" size="sm" onClick={onRetry}>
            Check again
          </Button>
        </div>
      )}
    </div>
  );
}
