import { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { useUIStore } from '@/store/ui.store';
import { cn } from '@/utils/cn';

const BRAND_LETTERS = ['S', 'O', 'C', 'I', 'A', 'L', 'Y'];

/** Cinematic timing, in milliseconds. Total launch ~2.9s. */
const TIMING = {
  exit: 2350,
  remove: 2950,
  reducedRemove: 1100,
};

/**
 * The SOCIALY launch sequence.
 *
 * Mounted once at the application root: it owns its visibility state, so React
 * re-renders never replay it, and it is layered above the router without
 * delaying auth, data fetching or route guards. The underlying app is mounted
 * the whole time, so the fade reveals a live screen rather than a reload.
 */
export function LaunchSplash() {
  const theme = useUIStore((state) => state.theme);
  const reduceMotion = useReducedMotion();
  const [visible, setVisible] = useState(true);
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    if (!visible) return;

    const previousOverflow = document.body.style.overflow;
    const previousPadding = document.body.style.paddingRight;
    const scrollbar = window.innerWidth - document.documentElement.clientWidth;
    document.body.style.overflow = 'hidden';
    if (scrollbar > 0) document.body.style.paddingRight = `${scrollbar}px`;

    return () => {
      document.body.style.overflow = previousOverflow;
      document.body.style.paddingRight = previousPadding;
    };
  }, [visible]);

  useEffect(() => {
    if (reduceMotion) {
      const remove = window.setTimeout(() => setVisible(false), TIMING.reducedRemove);
      return () => window.clearTimeout(remove);
    }

    const exit = window.setTimeout(() => setExiting(true), TIMING.exit);
    const remove = window.setTimeout(() => setVisible(false), TIMING.remove);
    return () => {
      window.clearTimeout(exit);
      window.clearTimeout(remove);
    };
  }, [reduceMotion]);

  if (!visible) return null;

  const dark = theme === 'dark';

  return (
    <motion.div
      role="status"
      aria-label="SOCIALY is starting"
      initial={false}
      animate={
        exiting && !reduceMotion
          ? { opacity: 0, scale: 1.035 }
          : { opacity: 1, scale: 1 }
      }
      transition={{
        duration: exiting ? 0.62 : 0.3,
        ease: [0.22, 0.61, 0.36, 1],
      }}
      className={cn(
        'fixed inset-0 z-[200] flex flex-col items-center justify-center overflow-hidden',
        dark ? 'launch-obsidian text-[#f5f0e7]' : 'launch-pearl text-[#18232a]',
      )}
      style={{ transformOrigin: 'center center' }}
    >
      {/* Ambient light and engraved grid */}
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        <div className="launch-grid absolute inset-0" />
        <div
          className={cn(
            'absolute left-1/2 top-[38%] h-[62vh] w-[62vh] -translate-x-1/2 -translate-y-1/2 rounded-full',
            dark
              ? 'bg-[radial-gradient(circle,rgb(214_183_122/0.13),transparent_64%)]'
              : 'bg-[radial-gradient(circle,rgb(178_139_78/0.16),transparent_66%)]',
          )}
        />
        <div
          className={cn(
            'absolute -right-24 bottom-0 h-[50vh] w-[50vh] rounded-full',
            dark
              ? 'bg-[radial-gradient(circle,rgb(85_214_194/0.07),transparent_66%)]'
              : 'bg-[radial-gradient(circle,rgb(22_142_131/0.055),transparent_68%)]',
          )}
        />
        <div
          className={cn(
            'absolute inset-0',
            dark
              ? 'bg-[radial-gradient(ellipse_at_center,transparent_30%,rgb(5_7_10/0.75)_100%)]'
              : 'bg-[radial-gradient(ellipse_at_center,transparent_34%,rgb(226_221_209/0.9)_100%)]',
          )}
        />
      </div>

      {/* Editorial corner marks */}
      <div
        className={cn(
          'pointer-events-none absolute inset-x-6 top-6 flex items-center justify-between text-[8px] font-bold uppercase tracking-[0.32em] sm:inset-x-10 sm:top-8',
          dark ? 'text-white/25' : 'text-[#18232a]/30',
        )}
        aria-hidden="true"
      >
        <span className="flex items-center gap-2">
          <span className={cn('h-px w-8', dark ? 'bg-white/20' : 'bg-[#18232a]/20')} />
          Launch
        </span>
        <span>MMXXVI</span>
      </div>

      <div className="relative flex flex-col items-center px-6">
        {/* Logo reveal */}
        <motion.div
          initial={
            reduceMotion
              ? { opacity: 0 }
              : { opacity: 0, scale: 0.76, filter: 'blur(12px)' }
          }
          animate={
            reduceMotion
              ? { opacity: 1 }
              : { opacity: 1, scale: 1, filter: 'blur(0px)' }
          }
          transition={{ duration: reduceMotion ? 0.3 : 1.05, ease: [0.16, 1, 0.3, 1] }}
          className="relative"
        >
          <motion.span
            aria-hidden="true"
            initial={reduceMotion ? false : { opacity: 0, scale: 0.72 }}
            animate={reduceMotion ? undefined : { opacity: 1, scale: 1 }}
            transition={{ duration: 1.4, ease: [0.22, 0.61, 0.36, 1] }}
            className={cn(
              'absolute -inset-7 rounded-[38px] border',
              dark ? 'border-brand/[0.16]' : 'border-brand/20',
            )}
          />
          <motion.span
            aria-hidden="true"
            initial={reduceMotion ? false : { opacity: 0, scale: 0.6 }}
            animate={reduceMotion ? undefined : { opacity: 1, scale: 1 }}
            transition={{ duration: 1.6, delay: 0.1, ease: [0.22, 0.61, 0.36, 1] }}
            className={cn(
              'absolute -inset-14 rounded-[54px] border',
              dark ? 'border-brand/[0.07]' : 'border-brand/[0.1]',
            )}
          />

          <span
            className={cn(
              'absolute left-1/2 top-1/2 h-[300px] w-[300px] -translate-x-1/2 -translate-y-1/2 rounded-full sm:h-[340px] sm:w-[340px] lg:h-[390px] lg:w-[390px]',
              dark
                ? 'bg-[radial-gradient(circle,rgb(214_183_122/0.2),transparent_68%)]'
                : 'bg-[radial-gradient(circle,rgb(178_139_78/0.18),transparent_70%)]',
            )}
            aria-hidden="true"
          />

          <span className="relative block overflow-hidden rounded-[26px] shadow-[0_24px_70px_-26px_rgb(0_0_0/0.7)] ring-1 ring-inset ring-brand/20">
            <img
              src="/socialy-mark.svg"
              alt=""
              width={96}
              height={96}
              draggable={false}
              className="block h-[88px] w-[88px] select-none sm:h-[102px] sm:w-[102px] lg:h-[112px] lg:w-[112px]"
            />
            {!reduceMotion && (
              <motion.span
                aria-hidden="true"
                initial={{ x: '-140%' }}
                animate={{ x: '240%' }}
                transition={{ delay: 1.55, duration: 0.85, ease: [0.4, 0, 0.2, 1] }}
                className="pointer-events-none absolute inset-y-0 w-1/2 skew-x-[-18deg] bg-gradient-to-r from-transparent via-white/30 to-transparent"
              />
            )}
          </span>
        </motion.div>

        {/* Wordmark reveal */}
        <div
          className="mt-8 flex items-baseline overflow-hidden px-1 sm:mt-9"
          style={{ gap: '0.12em' }}
          aria-hidden="true"
        >
          {BRAND_LETTERS.map((letter, index) => (
            <motion.span
              key={`${letter}-${index}`}
              initial={
                reduceMotion ? { opacity: 0 } : { opacity: 0, y: 18, filter: 'blur(6px)' }
              }
              animate={
                reduceMotion ? { opacity: 1 } : { opacity: 1, y: 0, filter: 'blur(0px)' }
              }
              transition={{
                duration: reduceMotion ? 0.25 : 0.62,
                delay: reduceMotion ? 0 : 0.5 + index * 0.055,
                ease: [0.16, 1, 0.3, 1],
              }}
              className="font-display text-[46px] leading-none tracking-[0.04em] sm:text-[60px] lg:text-[68px]"
            >
              {letter}
            </motion.span>
          ))}
          <motion.span
            aria-hidden="true"
            initial={{ opacity: 0, scale: 0 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: reduceMotion ? 0 : 1.02, duration: 0.4, ease: 'easeOut' }}
            className="mb-[10px] h-[5px] w-[5px] shrink-0 rounded-full bg-accent shadow-[0_0_12px_rgb(85_214_194/0.8)]"
          />
        </div>

        <motion.span
          aria-hidden="true"
          initial={{ opacity: 0, scaleX: 0 }}
          animate={{ opacity: 1, scaleX: 1 }}
          transition={{ delay: reduceMotion ? 0 : 1.08, duration: 0.75, ease: [0.22, 0.61, 0.36, 1] }}
          className="mt-5 h-px w-28 origin-center bg-gradient-to-r from-transparent via-brand to-transparent sm:w-36"
        />

        <motion.p
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: reduceMotion ? 0.1 : 1.24, duration: 0.6, ease: 'easeOut' }}
          className={cn(
            'mt-4 text-center text-[8.5px] font-bold uppercase tracking-[0.36em] sm:text-[9px] lg:text-[10px]',
            dark ? 'text-[#f5f0e7]/45' : 'text-[#18232a]/45',
          )}
        >
          A considered social space
        </motion.p>
      </div>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: reduceMotion ? 0 : 1.5, duration: 0.7 }}
        className={cn(
          'absolute bottom-8 flex items-center gap-2 text-[8px] font-bold uppercase tracking-[0.28em] sm:bottom-10',
          dark ? 'text-white/25' : 'text-[#18232a]/32',
        )}
        aria-hidden="true"
      >
        <span className={cn('h-px w-6', dark ? 'bg-white/20' : 'bg-[#18232a]/20')} />
        Share with intention
      </motion.div>
    </motion.div>
  );
}
