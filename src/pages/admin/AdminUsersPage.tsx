import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Ban, CheckCircle2, RefreshCw, Search, ShieldCheck, ShieldOff } from 'lucide-react';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { Input } from '@/components/ui/Input';
import { ListSkeleton } from '@/components/ui/Skeletons';
import { PageHeader } from '@/components/ui/PageHeader';
import { AdminPagination } from '@/components/admin/AdminPagination';
import { AdminStatusBadge } from '@/components/admin/AdminStatusBadge';
import { UnavailableNotice } from '@/components/settings/UnavailableNotice';
import { adminService } from '@/services/admin.service';
import { useAuthStore } from '@/store/auth.store';
import { toastError, toastSuccess } from '@/store/toast.store';
import { usePagedQuery } from '@/hooks/usePagedQuery';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { getErrorMessage } from '@/utils/api-error';
import { formatDate, fullNumber } from '@/utils/format';
import type { AdminListQuery, AdminUser } from '@/types/admin';

type ActionTarget = { user: AdminUser; type: 'status' | 'role' };

export default function AdminUsersPage() {
  useDocumentTitle('Admin users');
  const currentUser = useAuthStore((state) => state.user);
  const [searchInput, setSearchInput] = useState('');
  const [statusInput, setStatusInput] = useState('');
  const [actionTarget, setActionTarget] = useState<ActionTarget | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  const users = usePagedQuery<AdminUser, AdminListQuery>((page, filters) =>
    adminService.getUsers({ ...filters, page, limit: 20 }),
  {});

  const applyFilters = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    users.applyFilters({
      search: searchInput.trim() || undefined,
      status: statusInput || undefined,
    });
  };

  const resetFilters = () => {
    setSearchInput('');
    setStatusInput('');
    users.applyFilters({});
  };

  const runAction = async () => {
    if (!actionTarget || actionLoading) return;
    setActionLoading(true);
    try {
      if (actionTarget.type === 'status') {
        const nextStatus = actionTarget.user.status === 'active' ? 'suspended' : 'active';
        await adminService.updateUserStatus(actionTarget.user.id, nextStatus);
        toastSuccess(
          nextStatus === 'suspended' ? 'User suspended' : 'User activated',
          `@${actionTarget.user.username} is now ${nextStatus}.`,
        );
      } else {
        const nextRole = actionTarget.user.role === 'admin' ? 'user' : 'admin';
        await adminService.updateUserRole(actionTarget.user.id, nextRole);
        toastSuccess(
          nextRole === 'admin' ? 'Admin access granted' : 'Admin access removed',
          `@${actionTarget.user.username} is now ${nextRole === 'admin' ? 'an admin' : 'a regular user'}.`,
        );
      }
      setActionTarget(null);
      await users.reload();
    } catch (error) {
      toastError('Could not update user', getErrorMessage(error));
    } finally {
      setActionLoading(false);
    }
  };

  const actionDescription = (() => {
    if (!actionTarget) return '';
    if (actionTarget.type === 'status') {
      return actionTarget.user.status === 'active'
        ? `@${actionTarget.user.username} will be signed out and prevented from using SOCIALY until reactivated.`
        : `@${actionTarget.user.username} will regain access to SOCIALY immediately.`;
    }
    return actionTarget.user.role === 'admin'
      ? `@${actionTarget.user.username} will lose access to the admin console.`
      : `@${actionTarget.user.username} will gain full access to the admin console.`;
  })();

  const missingEndpoint = users.errorStatus === 404 || users.errorStatus === 501;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Administration"
        title="Users"
        description="Search accounts, review roles and suspend or reactivate access."
        actions={
          <Button
            variant="outline"
            size="sm"
            onClick={() => void users.reload()}
            loading={users.status === 'loading'}
            leftIcon={users.status !== 'loading' ? <RefreshCw className="h-3.5 w-3.5" /> : undefined}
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
            placeholder="Search by name, username or email"
            aria-label="Search users"
            icon={<Search className="h-4 w-4" />}
          />
        </div>
        <div className="sm:w-44">
          <label htmlFor="user-status-filter" className="field-label">
            Status
          </label>
          <select
            id="user-status-filter"
            value={statusInput}
            onChange={(event) => setStatusInput(event.target.value)}
            className="field-base h-12"
          >
            <option value="">All statuses</option>
            <option value="active">Active</option>
            <option value="suspended">Suspended</option>
            <option value="deactivated">Deactivated</option>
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

      <section className="surface-card p-4 sm:p-5" aria-busy={users.status === 'loading'}>
        <div className="mb-2 flex items-center justify-between gap-3">
          <p className="text-xs font-semibold text-muted">
            {users.status === 'success' ? `${fullNumber(users.total)} users` : 'Users'}
          </p>
        </div>

        {users.status === 'loading' ? (
          <ListSkeleton count={6} />
        ) : missingEndpoint ? (
          <UnavailableNotice

            onRetry={() => void users.reload()}
          />
        ) : users.status === 'error' ? (
          <ErrorState
            compact
            title="Could not load users"
            message={users.error ?? 'We could not load members just now.'}
            onRetry={() => void users.reload()}
          />
        ) : users.items.length === 0 ? (
          <EmptyState
            title="No users match those filters"
            description="Try a different search term or status filter."
          />
        ) : (
          <div className="divide-y divide-line">
            {users.items.map((user) => {
              const isSelf = currentUser?.id === user.id;
              const isSuperAdmin = user.role === 'super_admin';
              const statusAction = user.status === 'active' ? 'Suspend' : 'Activate';
              const canChangeStatus = user.status !== 'deactivated' && !isSelf;
              const canChangeRole = !isSuperAdmin && !isSelf;

              return (
                <div key={user.id} className="flex flex-col gap-3 py-4 lg:flex-row lg:items-center">
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <Link
                      to={`/profile/${user.username}`}
                      className="shrink-0 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/30"
                      aria-label={`View ${user.name}`}
                    >
                      <Avatar src={user.avatarUrl} name={user.name} size="md" />
                    </Link>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Link
                          to={`/profile/${user.username}`}
                          className="truncate text-[13px] font-bold text-ink hover:underline"
                        >
                          {user.name}
                        </Link>
                        {user.isVerified && <Badge variant="accent">Verified</Badge>}
                        {isSelf && <Badge variant="outline">You</Badge>}
                      </div>
                      <p className="truncate text-[11px] text-muted">@{user.username}</p>
                      <p className="truncate text-[10px] text-muted">{user.email}</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 pl-14 text-[11px] text-muted sm:grid-cols-4 lg:flex lg:items-center lg:gap-5 lg:pl-0">
                    <div>
                      <p className="font-semibold text-ink">
                        {user.role === 'super_admin' ? 'Super admin' : user.role === 'admin' ? 'Admin' : 'User'}
                      </p>
                      <p>Role</p>
                    </div>
                    <div>
                      <AdminStatusBadge status={user.status} />
                      <p className="mt-1">Status</p>
                    </div>
                    <div>
                      <p className="font-semibold text-ink">{fullNumber(user.postsCount)}</p>
                      <p>Posts</p>
                    </div>
                    <div>
                      <p className="font-semibold text-ink">{fullNumber(user.followersCount)}</p>
                      <p>Followers</p>
                    </div>
                    <div>
                      <p className="font-semibold text-ink">
                        {formatDate(user.createdAt, { month: 'short', day: 'numeric', year: 'numeric' })}
                      </p>
                      <p>Joined</p>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2 pl-14 lg:justify-end lg:pl-0">
                    {canChangeStatus && (
                      <Button
                        variant="outline"
                        size="sm"
                        leftIcon={
                          user.status === 'active' ? (
                            <Ban className="h-3.5 w-3.5" />
                          ) : (
                            <CheckCircle2 className="h-3.5 w-3.5" />
                          )
                        }
                        onClick={() => setActionTarget({ user, type: 'status' })}
                      >
                        {statusAction}
                      </Button>
                    )}
                    {canChangeRole && (
                      <Button
                        variant="ghost"
                        size="sm"
                        leftIcon={
                          user.role === 'admin' ? (
                            <ShieldOff className="h-3.5 w-3.5" />
                          ) : (
                            <ShieldCheck className="h-3.5 w-3.5" />
                          )
                        }
                        onClick={() => setActionTarget({ user, type: 'role' })}
                      >
                        {user.role === 'admin' ? 'Remove admin' : 'Make admin'}
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {users.status === 'success' && (
          <AdminPagination
            page={users.page}
            totalPages={users.totalPages}
            total={users.total}
            pageSize={users.pageSize}
            onPageChange={users.setPage}
          />
        )}
      </section>

      <ConfirmDialog
        open={Boolean(actionTarget)}
        title={
          actionTarget?.type === 'status'
            ? actionTarget.user.status === 'active'
              ? 'Suspend this user?'
              : 'Reactivate this user?'
            : actionTarget?.user.role === 'admin'
              ? 'Remove admin access?'
              : 'Grant admin access?'
        }
        description={actionDescription}
        confirmLabel={
          actionTarget?.type === 'status'
            ? actionTarget.user.status === 'active'
              ? 'Suspend user'
              : 'Activate user'
            : actionTarget?.user.role === 'admin'
              ? 'Remove admin'
              : 'Make admin'
        }
        loading={actionLoading}
        danger={
          actionTarget?.type === 'status'
            ? actionTarget.user.status === 'active'
            : actionTarget?.user.role === 'admin'
        }
        onConfirm={() => void runAction()}
        onClose={() => {
          if (!actionLoading) setActionTarget(null);
        }}
      />
    </div>
  );
}
