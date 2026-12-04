import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { Logo } from '@/components/ui/Logo';
import { Spinner } from '@/components/ui/Spinner';
import { ErrorState } from '@/components/ui/ErrorState';
import { useAuthStore } from '@/store/auth.store';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

export default function SplashPage() {
  useDocumentTitle('Welcome');
  const navigate = useNavigate();
  const status = useAuthStore((state) => state.status);
  const initialized = useAuthStore((state) => state.initialized);
  const error = useAuthStore((state) => state.error);
  const initialize = useAuthStore((state) => state.initialize);

  useEffect(() => {
    if (!initialized) void initialize();
  }, [initialized, initialize]);

  useEffect(() => {
    if (status === 'authenticated') {
      navigate('/home', { replace: true });
    } else if (status === 'unauthenticated') {
      navigate('/login', { replace: true });
    }
  }, [status, navigate]);

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-canvas px-6">
      <motion.div
        initial={{ opacity: 0, scale: 0.94 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.55, ease: 'easeOut' }}
        className="flex flex-col items-center"
      >
        <div className="relative">
          <div className="absolute inset-0 -z-10 animate-pulse rounded-[22px] bg-brand/30 blur-2xl" />
          <Logo compact className="scale-125" />
        </div>
        <p className="mt-7 font-display text-4xl tracking-tight text-ink">SOCIALY</p>
        <p className="mt-2 text-[11px] font-bold uppercase tracking-[0.28em] text-muted">
          Share with intention
        </p>

        {status === 'error' ? (
          <div className="mt-10 w-full max-w-md">
            <ErrorState
              message={error ?? 'We could not connect just now.'}
              onRetry={() => void initialize(true)}
              compact
            />
            <p className="mt-3 text-center text-[11px] text-muted">
              Check your internet connection, then try again.
            </p>
          </div>
        ) : (
          <div className="mt-10 flex items-center gap-2 rounded-full border border-line bg-surface px-4 py-2.5 shadow-soft">
            <Spinner label="Preparing SOCIALY" />
            <span className="text-[11px] font-semibold text-muted">
              {status === 'loading' ? 'Checking your session…' : 'Preparing your space…'}
            </span>
          </div>
        )}
      </motion.div>

      <p className="absolute bottom-6 text-[10px] font-semibold uppercase tracking-[0.2em] text-muted/60">
        Socialy © {new Date().getFullYear()}
      </p>
    </main>
  );
}
