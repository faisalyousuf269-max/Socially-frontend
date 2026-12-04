import { useEffect, useId, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { IconButton } from './IconButton';
import { CloseGlyph } from './icons';
import { cn } from '@/utils/cn';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  description?: string;
  children: ReactNode;
  size?: 'sm' | 'md' | 'lg';
  hideClose?: boolean;
  layer?: 'base' | 'nested';
}

const sizeStyles = {
  sm: 'max-w-md',
  md: 'max-w-xl',
  lg: 'max-w-3xl',
};

const layerStyles = {
  base: 'z-[80]',
  nested: 'z-[120]',
};

export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  size = 'md',
  hideClose = false,
  layer = 'base',
}: ModalProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const descriptionId = useId();

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    panelRef.current?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          key="modal"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className={cn(
            'fixed inset-0 flex items-end justify-center p-0 sm:items-center sm:p-6',
            layerStyles[layer],
          )}
        >
          <div
            className="absolute inset-0 bg-[#070a0e]/72 backdrop-blur-[6px]"
            onClick={onClose}
            aria-hidden="true"
          />
          <motion.div
            ref={panelRef}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            aria-label={title ?? 'Dialog'}
            aria-describedby={description ? descriptionId : undefined}
            initial={{ opacity: 0, y: 26, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 18, scale: 0.985 }}
            transition={{ type: 'spring', stiffness: 380, damping: 34 }}
            className={cn(
              'relative z-10 max-h-[90dvh] w-full overflow-y-auto rounded-t-[22px] border border-line bg-elevated p-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-lift outline-none sm:rounded-[20px] sm:p-6 sm:pb-6',
              sizeStyles[size],
            )}
          >
            <div
              className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-brand/60 to-transparent"
              aria-hidden="true"
            />
            <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-line-strong/70 sm:hidden" aria-hidden="true" />
            {(title || !hideClose) && (
              <div className="mb-5 flex items-start justify-between gap-4">
                <div className="min-w-0 break-words">
                  {title && (
                    <h2 className="font-display text-[26px] leading-none tracking-[-0.015em] text-ink">
                      {title}
                    </h2>
                  )}
                  {description && (
                    <p
                      id={descriptionId}
                      className="mt-2 max-w-prose text-[12.5px] leading-relaxed text-muted"
                    >
                      {description}
                    </p>
                  )}
                </div>
                {!hideClose && (
                  <IconButton
                    label="Close dialog"
                    className="-mr-1 -mt-1"
                    onClick={(event) => {
                      event.preventDefault();
                      event.stopPropagation();
                      onClose();
                    }}
                  >
                    <CloseGlyph size={18} />
                  </IconButton>
                )}
              </div>
            )}
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
