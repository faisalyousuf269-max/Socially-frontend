import { Spinner } from '@/components/ui/Spinner';

export function RouteFallback() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-canvas px-6">
      <div className="flex items-center gap-2 rounded-full border border-line bg-surface px-4 py-2.5 shadow-soft">
        <Spinner label="Loading page" />
        <span className="text-[11px] font-semibold text-muted">Loading…</span>
      </div>
    </div>
  );
}
