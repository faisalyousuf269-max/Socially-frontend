import { CloudOff, RefreshCw, TriangleAlert } from 'lucide-react';
import { Button } from './Button';
import { cn } from '@/utils/cn';

interface ErrorStateProps {
  title?: string;
  message: string;
  onRetry?: () => void;
  compact?: boolean;
  className?: string;
}

export function ErrorState({
  title = 'We hit a small snag',
  message,
  onRetry,
  compact = false,
  className,
}: ErrorStateProps) {
  const normalized = message.toLowerCase();
  const offline =
    normalized.includes('connect to socialy') ||
    normalized.includes('could not connect') ||
    normalized.includes('internet connection') ||
    normalized.includes('unable to reach');

  return (
    <div
      className={cn(
        'surface-card flex flex-col items-center justify-center px-6 text-center',
        compact ? 'py-8' : 'py-14',
        className,
      )}
      role="alert"
    >
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-[14px] border border-danger/25 bg-danger/[0.08] text-danger">
        {offline ? <CloudOff className="h-5 w-5" /> : <TriangleAlert className="h-5 w-5" />}
      </div>
      <h2 className="font-display text-[23px] leading-tight text-ink">
        {offline ? 'You seem to be offline' : title}
      </h2>
      <p className="mt-2 max-w-md text-[12.5px] leading-relaxed text-muted">{message}</p>
      {onRetry && (
        <Button
          variant="outline"
          size="sm"
          className="mt-5"
          onClick={onRetry}
          leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
        >
          Try again
        </Button>
      )}
    </div>
  );
}
