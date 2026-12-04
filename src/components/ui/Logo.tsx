import { Link } from 'react-router-dom';
import { cn } from '@/utils/cn';
import { SocialyMonogram } from './icons';

interface LogoProps {
  compact?: boolean;
  className?: string;
  to?: string;
  inverted?: boolean;
}

/**
 * The SOCIALY wordmark. An engraved monogram sits in a lacquer seal beside a
 * serif wordmark — the brand reads as a label, not as an app icon.
 */
export function Logo({ compact = false, className, to = '/home', inverted = false }: LogoProps) {
  return (
    <Link
      to={to}
      aria-label="SOCIALY home"
      className={cn('group/logo inline-flex rounded-xl focus-visible:outline-none', className)}
    >
      <span className="inline-flex items-center gap-3">
        <span className="relative inline-flex h-[38px] w-[38px] shrink-0 items-center justify-center overflow-hidden rounded-[11px] bg-[#0f141a] shadow-[0_10px_26px_-14px_rgb(0_0_0/0.85),inset_0_1px_0_rgb(255_255_255/0.08)] ring-1 ring-inset ring-[#d6b77a]/25">
          <span
            className="absolute inset-0 bg-[radial-gradient(circle_at_26%_14%,rgb(214_183_122/0.24),transparent_58%)]"
            aria-hidden="true"
          />
          <SocialyMonogram className="relative h-[30px] w-[30px] text-[#e8d3a5]" />
        </span>
        {!compact && (
          <span className="flex flex-col">
            <span
              className={cn(
                'font-display text-[25px] leading-none tracking-[0.005em]',
                inverted ? 'text-[#f5f0e7]' : 'text-ink',
              )}
            >
              Socialy
            </span>
            <span className="mt-[5px] flex items-center gap-1.5" aria-hidden="true">
              <span className="h-px w-7 bg-gradient-to-r from-brand/80 to-transparent" />
              <span className="text-[7.5px] font-bold uppercase tracking-[0.28em] text-muted/80">
                Social space
              </span>
            </span>
          </span>
        )}
      </span>
    </Link>
  );
}
