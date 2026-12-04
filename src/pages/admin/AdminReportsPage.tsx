import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Eye, Flag, RefreshCw, Search, XCircle } from 'lucide-react';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { Input } from '@/components/ui/Input';
import { ListSkeleton } from '@/components/ui/Skeletons';
import { PageHeader } from '@/components/ui/PageHeader';
import { AdminPagination } from '@/components/admin/AdminPagination';
import { AdminStatusBadge } from '@/components/admin/AdminStatusBadge';
import { UnavailableNotice } from '@/components/settings/UnavailableNotice';
import { adminService } from '@/services/admin.service';
import { toastError, toastSuccess } from '@/store/toast.store';
import { usePagedQuery } from '@/hooks/usePagedQuery';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { getErrorMessage } from '@/utils/api-error';
import { fullNumber, timeAgo, truncate } from '@/utils/format';
import type { AdminListQuery, Report } from '@/types/admin';

type ReportAction = { id: string; action: 'resolve' | 'dismiss' };

export default function AdminReportsPage() {
  useDocumentTitle('Admin reports');
  const [searchInput, setSearchInput] = useState('');
  const [statusInput, setStatusInput] = useState('open');
  const [pendingAction, setPendingAction] = useState<ReportAction | null>(null);

  const reports = usePagedQuery<Report, AdminListQuery>((page, filters) =>
    adminService.getReports({ ...filters, page, limit: 20 }),
  { status: 'open' });

  const applyFilters = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    reports.applyFilters({
      search: searchInput.trim() || undefined,
      status: statusInput || undefined,
    });
  };

  const resetFilters = () => {
    setSearchInput('');
    setStatusInput('open');
    reports.applyFilters({ status: 'open' });
  };

  const runAction = async (report: Report, action: 'resolve' | 'dismiss') => {
    if (pendingAction) return;
    setPendingAction({ id: report.id, action });
    try {
      if (action === 'resolve') {
        await adminService.resolveReport(report.id);
        toastSuccess('Report resolved', 'The report has been marked as actioned.');
      } else {
        await adminService.dismissReport(report.id);
        toastSuccess('Report dismissed', 'The report has been closed without action.');
      }
      await reports.reload();
    } catch (error) {
      toastError('Could not update report', getErrorMessage(error));
    } finally {
      setPendingAction(null);
    }
  };

  const missingEndpoint = reports.errorStatus === 404 || reports.errorStatus === 501;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Administration"
        title="Reports"
        description="Triage member reports, resolve actioned content and dismiss invalid reports."
        actions={
          <Button
            variant="outline"
            size="sm"
            onClick={() => void reports.reload()}
            loading={reports.status === 'loading'}
            leftIcon={reports.status !== 'loading' ? <RefreshCw className="h-3.5 w-3.5" /> : undefined}
          >
            Refresh
          </Button>
        }
      />

      <form onSubmit={applyFilters} className="surface-card flex flex-col gap-3 p-4 sm:flex-row sm:items-end">
        <div className="min-w-0 flex-1">
          <Input
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Search reasons, reporters or target previews"
            aria-label="Search reports"
            icon={<Search className="h-4 w-4" />}
          />
        </div>
        <div className="sm:w-44">
          <label htmlFor="report-status-filter" className="field-label">
            Status
          </label>
          <select
            id="report-status-filter"
            value={statusInput}
            onChange={(event) => setStatusInput(event.target.value)}
            className="field-base h-12"
          >
            <option value="">All statuses</option>
            <option value="open">Open</option>
            <option value="reviewing">Reviewing</option>
            <option value="resolved">Resolved</option>
            <option value="dismissed">Dismissed</option>
          </select>
        </div>
        <div className="flex gap-2">
          <Button type="submit" size="md">
            Apply
          </Button>
          <Button type="button" variant="ghost" size="md" onClick={resetFilters}>
            Reset
          </Button>
        </div>
      </form>

      <section className="surface-card p-4 sm:p-5" aria-busy={reports.status === 'loading'}>
        <p className="mb-2 text-xs font-semibold text-muted">
          {reports.status === 'success' ? `${fullNumber(reports.total)} reports` : 'Reports'}
        </p>

        {reports.status === 'loading' ? (
          <ListSkeleton count={6} />
        ) : missingEndpoint ? (
          <UnavailableNotice

            onRetry={() => void reports.reload()}
          />
        ) : reports.status === 'error' ? (
          <ErrorState
            compact
            title="Could not load reports"
            message={reports.error ?? 'We could not load reports just now.'}
            onRetry={() => void reports.reload()}
          />
        ) : reports.items.length === 0 ? (
          <EmptyState
            icon={<Flag className="h-5 w-5" />}
            title="No reports match those filters"
            description="Try a different status or search term."
          />
        ) : (
          <div className="divide-y divide-line">
            {reports.items.map((report) => {
              const isPending = pendingAction?.id === report.id;
              const actionable = report.status === 'open' || report.status === 'reviewing';

              return (
                <div key={report.id} className="flex flex-col gap-3 py-4 lg:flex-row lg:items-start">
                  <div className="flex min-w-0 flex-1 items-start gap-3">
                    <Avatar
                      src={report.reporter.avatarUrl}
                      name={report.reporter.name}
                      size="md"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <AdminStatusBadge status={report.status} />
                        <Badge variant="outline" className="capitalize">
                          {report.targetType}
                        </Badge>
                      </div>
                      <p className="mt-1.5 text-[13px] font-semibold leading-relaxed text-ink">
                        {truncate(report.reason, 220)}
                      </p>
                      {report.targetPreview && (
                        <p className="mt-1 line-clamp-2 rounded-xl border border-line bg-canvas/40 px-3 py-2 text-[11px] leading-relaxed text-muted">
                          {report.targetPreview}
                        </p>
                      )}
                      <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-[10px] text-muted">
                        <span>
                          Reported by @{report.reporter.username}
                        </span>
                        <span>·</span>
                        <span>{timeAgo(report.createdAt)}</span>
                        {report.resolvedAt && (
                          <>
                            <span>·</span>
                            <span>Closed {timeAgo(report.resolvedAt)}</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2 pl-14 lg:justify-end lg:pl-0">
                    {report.targetType === 'post' && (
                      <Link
                        to={`/post/${report.targetId}`}
                        className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-line bg-surface px-3.5 text-[13px] font-semibold text-ink transition-colors hover:bg-line/30 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand/20"
                      >
                        <Eye className="h-3.5 w-3.5" /> View post
                      </Link>
                    )}
                    {actionable && (
                      <>
                        <Button
                          variant="outline"
                          size="sm"
                          loading={isPending && pendingAction?.action === 'resolve'}
                          disabled={Boolean(pendingAction)}
                          leftIcon={<CheckCircle2 className="h-3.5 w-3.5" />}
                          onClick={() => void runAction(report, 'resolve')}
                        >
                          Resolve
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          loading={isPending && pendingAction?.action === 'dismiss'}
                          disabled={Boolean(pendingAction)}
                          leftIcon={<XCircle className="h-3.5 w-3.5" />}
                          onClick={() => void runAction(report, 'dismiss')}
                        >
                          Dismiss
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {reports.status === 'success' && (
          <AdminPagination
            page={reports.page}
            totalPages={reports.totalPages}
            total={reports.total}
            pageSize={reports.pageSize}
            onPageChange={reports.setPage}
          />
        )}
      </section>
    </div>
  );
}
