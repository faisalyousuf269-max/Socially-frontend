import { forwardRef, type TextareaHTMLAttributes } from 'react';
import { cn } from '@/utils/cn';

interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
  hint?: string;
  counter?: string;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  { label, error, hint, counter, className, id, ...props },
  ref,
) {
  const textareaId = id ?? props.name ?? label?.toLowerCase().replace(/\s+/g, '-');
  const descriptionId = error ? `${textareaId}-error` : hint ? `${textareaId}-hint` : undefined;

  return (
    <div className="w-full">
      {(label || counter) && (
        <div className="mb-1.5 flex items-end justify-between gap-3">
          {label && (
            <label htmlFor={textareaId} className="field-label mb-0">
              {label}
            </label>
          )}
          {counter && <span className="text-[11px] font-medium text-muted">{counter}</span>}
        </div>
      )}
      <textarea
        ref={ref}
        id={textareaId}
        aria-invalid={Boolean(error)}
        aria-describedby={descriptionId}
        className={cn(
          'field-base min-h-28 resize-y leading-relaxed',
          error && 'border-danger/70 focus:border-danger focus:ring-danger/10',
          className,
        )}
        {...props}
      />
      {error ? (
        <p id={`${textareaId}-error`} className="mt-1.5 text-xs font-medium text-danger" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p id={`${textareaId}-hint`} className="mt-1.5 text-xs text-muted">
          {hint}
        </p>
      ) : null}
    </div>
  );
});
