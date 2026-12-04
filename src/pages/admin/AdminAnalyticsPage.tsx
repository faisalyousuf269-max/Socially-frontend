import { useEffect, useState } from 'react';
import { FileText, Flag, Hash, Heart, MessageCircle, RefreshCw, Users } from 'lucide-react';
import { PageHeader } from '@/components/ui/PageHeader';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeletons';
import { ErrorState } from '@/components/ui/ErrorState';
import { Tabs } from '@/components/ui/Tabs';
import { AdminStatCard } from '@/components/admin/AdminStatCard';
import { AnalyticsChart } from '@/components/admin/AnalyticsChart';
import { UnavailableNotice } from '@/components/settings/UnavailableNotice';
import { adminService } from '@/services/admin.service';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { getErrorMessage, normalizeApiError } from '@/utils/api-error';
import { fullNumber } from '@/utils/format';
import type { AdminAnalytics } from '@/types/admin';

type Range = '7d' | '30d' | '90d';
type Metric = 'users' | 'posts' | 'engagements';
type LoadStatus = 'loading' | 'ready' | 'missing' | 'error';

const rangeItems = [
  { value: '7d' as const, label: '7 days' },
  { value: '30d' as const, label: '30 days' },
  { value: '90d' as const, label: '90 days' },
];

const metricItems = [
  { value: 'users' as const, label: 'Users' },
  { value: 'posts' as const, label: 'Posts' },
  { value: 'engagements' as const, label: 'Engagements' },
];

const metricLabels: Record<Metric, string> = {
  users: 'New users',
  posts: 'New posts',
  engagements: 'Engagements',
};

export default function AdminAnalyticsPage() {
  useDocumentTitle('Admin analytics');
  const [range, setRange] = useState<Range>('30d');
  const [metric, setMetric] = useState<Metric>('users');
  const [analytics, setAnalytics] = useState<AdminAnalytics | null>(null);
  const [status, setStatus] = useState<LoadStatus>('loading');
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    setStatus('loading');
    setError(null);

    adminService
      .getAnalytics(range)
      .then((result) => {
        if (!active) return;
        setAnalytics(result);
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
  }, [range, reloadKey]);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Administration"
        title="Analytics"
        description="Growth and engagement trends for the selected reporting window."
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

      <div className="max-w-md">
        <Tabs
          items={rangeItems}
          value={range}
          onChange={setRange}
          ariaLabel="Analytics date range"
        />
      </div>

      {status === 'loading' ? (
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {Array.from({ length: 5 }).map((_, index) => (
              <Skeleton key={index} className="h-28 rounded-3xl" />
            ))}
          </div>
          <Skeleton className="h-96 rounded-3xl" />
        </div>
      ) : status === 'missing' ? (
        <UnavailableNotice
          title="Analytics are not available yet"
          description="Detailed reporting will appear here as soon as it is ready."
          onRetry={() => setReloadKey((current) => current + 1)}
        />
      ) : status === 'error' || !analytics ? (
        <ErrorState
          title="Could not load analytics"
          message={error ?? 'We could not load analytics just now.'}
          onRetry={() => setReloadKey((current) => current + 1)}
        />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <AdminStatCard
              label="Users"
              value={analytics.totals.users}
              icon={<Users className="h-5 w-5" />}
            />
            <AdminStatCard
              label="Posts"
              value={analytics.totals.posts}
              icon={<FileText className="h-5 w-5" />}
            />
            <AdminStatCard
              label="Likes"
              value={analytics.totals.likes}
              icon={<Heart className="h-5 w-5" />}
            />
            <AdminStatCard
              label="Comments"
              value={analytics.totals.comments}
              icon={<MessageCircle className="h-5 w-5" />}
            />
            <AdminStatCard
              label="Reports"
              value={analytics.totals.reports}
              icon={<Flag className="h-5 w-5" />}
            />
          </div>

          <section className="surface-card p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h2 className="text-sm font-bold text-ink">Trend</h2>
                <p className="mt-1 text-xs text-muted">
                  {metricLabels[metric]} across the last {range.replace('d', ' days')}.
                </p>
              </div>
              <div className="w-full sm:w-auto sm:min-w-[300px]">
                <Tabs
                  items={metricItems}
                  value={metric}
                  onChange={setMetric}
                  ariaLabel="Analytics metric"
                />
              </div>
            </div>
            <div className="mt-6">
              <AnalyticsChart
                series={analytics.series}
                metric={metric}
                label={metricLabels[metric]}
              />
            </div>
          </section>

          <section className="surface-card p-5 sm:p-6">
            <div className="flex items-center gap-2">
              <Hash className="h-4 w-4 text-brand" />
              <h2 className="text-sm font-bold text-ink">Top hashtags</h2>
            </div>
            <p className="mt-1 text-xs text-muted">Most-used tags in the selected range.</p>

            {analytics.topHashtags.length === 0 ? (
              <p className="mt-5 rounded-2xl border border-dashed border-line px-4 py-6 text-center text-xs text-muted">
                No hashtags were recorded for this range.
              </p>
            ) : (
              <div className="mt-4 divide-y divide-line">
                {analytics.topHashtags.map((tag, index) => (
                  <div key={tag.name} className="flex items-center justify-between gap-4 py-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-line/50 text-[10px] font-bold text-muted">
                        {index + 1}
                      </span>
                      <span className="truncate text-[13px] font-semibold text-ink">#{tag.name}</span>
                    </div>
                    <span className="shrink-0 text-[11px] font-semibold text-muted">
                      {fullNumber(tag.postCount)} posts
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
