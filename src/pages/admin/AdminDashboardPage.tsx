import { useEffect, useState } from 'react';
import {
  Activity,
  FileText,
  Flag,
  Heart,
  MessageCircle,
  RefreshCw,
  UserPlus,
  Users,
} from 'lucide-react';
import { PageHeader } from '@/components/ui/PageHeader';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeletons';
import { ErrorState } from '@/components/ui/ErrorState';
import { AdminStatCard } from '@/components/admin/AdminStatCard';
import { UnavailableNotice } from '@/components/settings/UnavailableNotice';
import { adminService } from '@/services/admin.service';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { getErrorMessage, normalizeApiError } from '@/utils/api-error';
import { fullNumber } from '@/utils/format';
import type { AdminStats } from '@/types/admin';

type LoadStatus = 'loading' | 'ready' | 'missing' | 'error';

export default function AdminDashboardPage() {
  useDocumentTitle('Admin overview');
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [status, setStatus] = useState<LoadStatus>('loading');
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    setStatus('loading');
    setError(null);

    adminService
      .getStats()
      .then((result) => {
        if (!active) return;
        setStats(result);
        setStatus('ready');
      })
      .catch((caught) => {
        if (!active) return;
        const statusCode = normalizeApiError(caught).status;
        setStatus(statusCode === 404 || statusCode === 501 ? 'missing' : 'error');
        setError(getErrorMessage(caught));
      });

    return () => {
      active = false;
    };
  }, [reloadKey]);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Admin console"
        title="Platform overview"
        description="A live snapshot of your community. Figures update when you refresh."
        actions={
          <Button
            variant="outline"
            size="sm"
            loading={status === 'loading'}
            onClick={() => setReloadKey((current) => current + 1)}
            leftIcon={status !== 'loading' ? <RefreshCw className="h-3.5 w-3.5" /> : undefined}
          >
            Refresh
          </Button>
        }
      />

      {status === 'loading' ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <Skeleton key={index} className="h-32 rounded-3xl" />
          ))}
        </div>
      ) : status === 'missing' ? (
        <UnavailableNotice
          title="Admin statistics are not available yet"
          description="Platform figures will appear here as soon as they are ready."
          onRetry={() => setReloadKey((current) => current + 1)}
        />
      ) : status === 'error' || !stats ? (
        <ErrorState
          title="Could not load platform statistics"
          message={error ?? 'We could not load the overview just now.'}
          onRetry={() => setReloadKey((current) => current + 1)}
        />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <AdminStatCard
              label="Total users"
              value={stats.users.total}
              icon={<Users className="h-5 w-5" />}
              hint={`${fullNumber(stats.users.newThisWeek)} joined this week`}
            />
            <AdminStatCard
              label="Active today"
              value={stats.users.activeToday}
              icon={<Activity className="h-5 w-5" />}
              hint="Users with activity in the last 24 hours"
            />
            <AdminStatCard
              label="Total posts"
              value={stats.posts.total}
              icon={<FileText className="h-5 w-5" />}
              hint={`${fullNumber(stats.posts.newThisWeek)} published this week`}
            />
            <AdminStatCard
              label="Open reports"
              value={stats.reports.open}
              icon={<Flag className="h-5 w-5" />}
              hint={`${fullNumber(stats.reports.resolvedThisWeek)} resolved this week`}
              className="border-danger/20"
            />
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <section className="surface-card p-5 sm:p-6">
              <h2 className="text-sm font-bold text-ink">Weekly growth</h2>
              <p className="mt-1 text-xs text-muted">New activity recorded during the current week.</p>
              <div className="mt-5 divide-y divide-line">
                <div className="flex items-center justify-between gap-4 py-3">
                  <span className="flex items-center gap-2 text-[13px] font-semibold text-muted">
                    <UserPlus className="h-4 w-4 text-brand" /> New users
                  </span>
                  <span className="text-lg font-extrabold text-ink">
                    {fullNumber(stats.users.newThisWeek)}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-4 py-3">
                  <span className="flex items-center gap-2 text-[13px] font-semibold text-muted">
                    <FileText className="h-4 w-4 text-brand" /> New posts
                  </span>
                  <span className="text-lg font-extrabold text-ink">
                    {fullNumber(stats.posts.newThisWeek)}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-4 py-3">
                  <span className="flex items-center gap-2 text-[13px] font-semibold text-muted">
                    <Flag className="h-4 w-4 text-brand" /> Reports resolved
                  </span>
                  <span className="text-lg font-extrabold text-ink">
                    {fullNumber(stats.reports.resolvedThisWeek)}
                  </span>
                </div>
              </div>
            </section>

            <section className="surface-card p-5 sm:p-6">
              <h2 className="text-sm font-bold text-ink">Engagement</h2>
              <p className="mt-1 text-xs text-muted">Cumulative interactions across the platform.</p>
              <div className="mt-5 grid grid-cols-2 gap-3">
                <div className="rounded-2xl border border-line bg-canvas/40 p-4">
                  <Heart className="h-5 w-5 text-brand" />
                  <p className="mt-3 text-2xl font-extrabold text-ink">
                    {fullNumber(stats.engagement.likes)}
                  </p>
                  <p className="mt-0.5 text-[11px] font-semibold text-muted">Likes</p>
                </div>
                <div className="rounded-2xl border border-line bg-canvas/40 p-4">
                  <MessageCircle className="h-5 w-5 text-accent" />
                  <p className="mt-3 text-2xl font-extrabold text-ink">
                    {fullNumber(stats.engagement.comments)}
                  </p>
                  <p className="mt-0.5 text-[11px] font-semibold text-muted">Comments</p>
                </div>
              </div>
            </section>
          </div>
        </>
      )}
    </div>
  );
}
