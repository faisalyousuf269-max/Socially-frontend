import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Compass, Home } from 'lucide-react';
import { Logo } from '@/components/ui/Logo';
import { Button } from '@/components/ui/Button';
import { useAuthStore } from '@/store/auth.store';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

export default function NotFoundPage() {
  useDocumentTitle('Page not found');
  const user = useAuthStore((state) => state.user);
  const navigate = useNavigate();

  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-canvas px-6 text-center">
      <div className="pointer-events-none absolute -top-24 h-72 w-72 rounded-full bg-brand/10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 h-72 w-72 rounded-full bg-accent/10 blur-3xl" />

      <div className="relative z-10">
        <Logo compact className="mx-auto scale-125" />
        <p className="brand-text mt-8 font-display text-7xl leading-none tracking-tight sm:text-8xl">404</p>
        <h1 className="mt-4 font-display text-2xl leading-tight text-ink sm:text-3xl">
          This page wandered off
        </h1>
        <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-muted">
          The link may be broken, or the page may have moved. Head back to the places that matter.
        </p>

        <div className="mt-7 flex flex-wrap items-center justify-center gap-2">
          <Button
            onClick={() => navigate(user ? '/home' : '/login')}
            leftIcon={<Home className="h-4 w-4" />}
          >
            {user ? 'Back to home' : 'Go to sign in'}
          </Button>
          {user && (
            <Button
              variant="outline"
              onClick={() => navigate('/explore')}
              leftIcon={<Compass className="h-4 w-4" />}
            >
              Explore
            </Button>
          )}
          <Button
            variant="ghost"
            onClick={() => navigate(-1)}
            leftIcon={<ArrowLeft className="h-4 w-4" />}
          >
            Go back
          </Button>
        </div>
      </div>
    </main>
  );
}
