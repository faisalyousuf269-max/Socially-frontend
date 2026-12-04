import { useEffect } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { Logo } from '@/components/ui/Logo';
import { Spinner } from '@/components/ui/Spinner';
import { ErrorState } from '@/components/ui/ErrorState';
import { useAuthStore } from '@/store/auth.store';

function SessionGate() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-canvas px-6">
      <Logo compact className="scale-125" />
      <div className="mt-8 flex items-center gap-2 rounded-full border border-line bg-surface px-4 py-2.5 shadow-soft">
        <Spinner label="Checking your session" />
        <span className="text-[11px] font-semibold text-muted">Checking your session…</span>
      </div>
    </main>
  );
}

function SessionFailure({ message, onRetry }: { message: string | null; onRetry: () => void }) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-canvas px-6">
      <div className="w-full max-w-md">
        <ErrorState
          title="Could not check your session"
          message={message ?? 'We could not connect just now.'}
          onRetry={onRetry}
        />
      </div>
    </main>
  );
}

export function RequireAuth() {
  const status = useAuthStore((state) => state.status);
  const initialized = useAuthStore((state) => state.initialized);
  const user = useAuthStore((state) => state.user);
  const error = useAuthStore((state) => state.error);
  const initialize = useAuthStore((state) => state.initialize);
  const location = useLocation();

  useEffect(() => {
    if (!initialized) void initialize();
  }, [initialized, initialize]);

  if (!initialized || status === 'idle' || status === 'loading') {
    return <SessionGate />;
  }

  if (status === 'error') {
    return <SessionFailure message={error} onRetry={() => void initialize(true)} />;
  }

  if (status !== 'authenticated' || !user) {
    const from = `${location.pathname}${location.search}${location.hash}`;
    return <Navigate to="/login" replace state={{ from }} />;
  }

  return <Outlet />;
}

export function GuestOnly() {
  const status = useAuthStore((state) => state.status);
  const initialized = useAuthStore((state) => state.initialized);
  const error = useAuthStore((state) => state.error);
  const initialize = useAuthStore((state) => state.initialize);

  useEffect(() => {
    if (!initialized) void initialize();
  }, [initialized, initialize]);

  if (!initialized || status === 'idle' || status === 'loading') {
    return <SessionGate />;
  }

  if (status === 'error') {
    return <SessionFailure message={error} onRetry={() => void initialize(true)} />;
  }

  if (status === 'authenticated') {
    return <Navigate to="/home" replace />;
  }

  return <Outlet />;
}

export function AdminGuestOnly() {
  const status = useAuthStore((state) => state.status);
  const initialized = useAuthStore((state) => state.initialized);
  const user = useAuthStore((state) => state.user);
  const error = useAuthStore((state) => state.error);
  const initialize = useAuthStore((state) => state.initialize);

  useEffect(() => {
    if (!initialized) void initialize();
  }, [initialized, initialize]);

  if (!initialized || status === 'idle' || status === 'loading') {
    return <SessionGate />;
  }

  if (status === 'error') {
    return <SessionFailure message={error} onRetry={() => void initialize(true)} />;
  }

  if (status === 'authenticated' && user) {
    const isAdmin = user.role === 'admin' || user.role === 'super_admin';
    return <Navigate to={isAdmin ? '/admin/dashboard' : '/home'} replace />;
  }

  return <Outlet />;
}

export function RequireAdmin() {
  const status = useAuthStore((state) => state.status);
  const initialized = useAuthStore((state) => state.initialized);
  const user = useAuthStore((state) => state.user);
  const error = useAuthStore((state) => state.error);
  const initialize = useAuthStore((state) => state.initialize);
  const location = useLocation();

  useEffect(() => {
    if (!initialized) void initialize();
  }, [initialized, initialize]);

  if (!initialized || status === 'idle' || status === 'loading') {
    return <SessionGate />;
  }

  if (status === 'error') {
    return <SessionFailure message={error} onRetry={() => void initialize(true)} />;
  }

  if (status !== 'authenticated' || !user) {
    const from = `${location.pathname}${location.search}${location.hash}`;
    return <Navigate to="/admin/login" replace state={{ from }} />;
  }

  if (user.role !== 'admin' && user.role !== 'super_admin') {
    return <Navigate to="/home" replace />;
  }

  return <Outlet />;
}
