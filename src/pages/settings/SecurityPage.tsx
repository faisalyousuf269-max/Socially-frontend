import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  KeyRound,
  Laptop,
  LogOut,
  MonitorSmartphone,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  UserX,
} from 'lucide-react';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { FormAlert } from '@/components/ui/FormAlert';
import { Input, PasswordInput } from '@/components/ui/Input';
import { LoadMore } from '@/components/ui/LoadMore';
import { Modal } from '@/components/ui/Modal';
import { Skeleton } from '@/components/ui/Skeletons';
import { SettingCard } from '@/components/settings/SettingCard';
import { UnavailableNotice } from '@/components/settings/UnavailableNotice';
import {
  changePasswordSchema,
  deactivateAccountSchema,
  deleteAccountSchema,
  type ChangePasswordValues,
  type DeactivateAccountValues,
  type DeleteAccountValues,
} from '@/schemas/forms.schema';
import { settingsService } from '@/services/settings.service';
import { useAuthStore } from '@/store/auth.store';
import { toastError, toastSuccess } from '@/store/toast.store';
import { useCursorQuery } from '@/hooks/useCursorQuery';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { formatDate, timeAgo } from '@/utils/format';
import { getErrorMessage, normalizeApiError } from '@/utils/api-error';
import type { BlockedUser, SessionInfo } from '@/types/settings';

type ResourceStatus = 'loading' | 'ready' | 'missing' | 'error';
type RevokeTarget = { type: 'one'; session: SessionInfo } | { type: 'others' };

export default function SecurityPage() {
  useDocumentTitle('Security');
  const navigate = useNavigate();
  const clearSession = useAuthStore((state) => state.clearSession);

  const [sessions, setSessions] = useState<SessionInfo[]>([]);
  const [sessionsStatus, setSessionsStatus] = useState<ResourceStatus>('loading');
  const [sessionsError, setSessionsError] = useState<string | null>(null);
  const [sessionsReloadKey, setSessionsReloadKey] = useState(0);
  const [revokeTarget, setRevokeTarget] = useState<RevokeTarget | null>(null);
  const [revoking, setRevoking] = useState(false);

  const [unblockingId, setUnblockingId] = useState<string | null>(null);
  const blockedQuery = useCursorQuery<BlockedUser>('blocked-users', (cursor) =>
    settingsService.getBlockedUsers(cursor, 10),
  );

  const [passwordError, setPasswordError] = useState<string | null>(null);
  const passwordForm = useForm<ChangePasswordValues>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: { currentPassword: '', newPassword: '', confirmPassword: '' },
  });

  const [deactivateOpen, setDeactivateOpen] = useState(false);
  const [deactivateError, setDeactivateError] = useState<string | null>(null);
  const [deactivating, setDeactivating] = useState(false);
  const deactivateForm = useForm<DeactivateAccountValues>({
    resolver: zodResolver(deactivateAccountSchema),
    defaultValues: { password: '' },
  });

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const deleteForm = useForm<DeleteAccountValues>({
    resolver: zodResolver(deleteAccountSchema),
    defaultValues: { password: '', confirmation: '' },
  });

  useEffect(() => {
    let active = true;
    setSessionsStatus('loading');
    setSessionsError(null);

    settingsService
      .getSessions()
      .then((result) => {
        if (!active) return;
        setSessions(result);
        setSessionsStatus('ready');
      })
      .catch((error) => {
        if (!active) return;
        const status = normalizeApiError(error).status;
        setSessionsStatus(status === 404 || status === 501 ? 'missing' : 'error');
        setSessionsError(getErrorMessage(error));
      });

    return () => {
      active = false;
    };
  }, [sessionsReloadKey]);

  const onChangePassword = passwordForm.handleSubmit(async (values) => {
    setPasswordError(null);
    try {
      await settingsService.changePassword({
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      });
      passwordForm.reset();
      toastSuccess('Password changed', 'Your password has been updated.');
    } catch (error) {
      setPasswordError(getErrorMessage(error));
    }
  });

  const confirmRevoke = async () => {
    if (!revokeTarget || revoking) return;
    setRevoking(true);
    try {
      if (revokeTarget.type === 'others') {
        await settingsService.revokeOtherSessions();
        setSessions((current) => current.filter((session) => session.isCurrent));
        toastSuccess('Other sessions signed out');
      } else {
        await settingsService.revokeSession(revokeTarget.session.id);
        setSessions((current) => current.filter((session) => session.id !== revokeTarget.session.id));
        toastSuccess('Session revoked');
      }
      setRevokeTarget(null);
    } catch (error) {
      toastError('Could not revoke session', getErrorMessage(error));
    } finally {
      setRevoking(false);
    }
  };

  const unblock = async (blocked: BlockedUser) => {
    if (unblockingId) return;
    setUnblockingId(blocked.id);
    try {
      await settingsService.unblockUser(blocked.user.username);
      blockedQuery.removeItem((item) => item.id === blocked.id);
      toastSuccess('User unblocked', `@${blocked.user.username} can interact with you again.`);
    } catch (error) {
      toastError('Could not unblock user', getErrorMessage(error));
    } finally {
      setUnblockingId(null);
    }
  };

  const onDeactivate = deactivateForm.handleSubmit(async (values) => {
    setDeactivateError(null);
    setDeactivating(true);
    try {
      await settingsService.deactivateAccount(values.password);
      clearSession();
      toastSuccess('Account deactivated', 'You have been signed out of SOCIALY.');
      navigate('/login', { replace: true });
    } catch (error) {
      setDeactivateError(getErrorMessage(error));
    } finally {
      setDeactivating(false);
    }
  });

  const onDelete = deleteForm.handleSubmit(async (values) => {
    setDeleteError(null);
    setDeleting(true);
    try {
      await settingsService.deleteAccount(values);
      clearSession();
      toastSuccess('Account deleted', 'Your account and content have been scheduled for deletion.');
      navigate('/login', { replace: true });
    } catch (error) {
      setDeleteError(getErrorMessage(error));
    } finally {
      setDeleting(false);
    }
  });

  const closeDeactivate = () => {
    if (deactivating) return;
    setDeactivateOpen(false);
    setDeactivateError(null);
    deactivateForm.reset();
  };

  const closeDelete = () => {
    if (deleting) return;
    setDeleteOpen(false);
    setDeleteError(null);
    deleteForm.reset();
  };

  const otherSessionCount = sessions.filter((session) => !session.isCurrent).length;
  const blockedMissing = blockedQuery.errorStatus === 404 || blockedQuery.errorStatus === 501;

  return (
    <div className="space-y-5">
      <SettingCard
        title="Password"
        description="Use a unique password you do not use anywhere else."
        icon={<KeyRound className="h-4 w-4" />}
        footer={
          <div className="flex justify-end">
            <Button
              size="sm"
              onClick={() => void onChangePassword()}
              loading={passwordForm.formState.isSubmitting}
            >
              Update password
            </Button>
          </div>
        }
      >
        <form onSubmit={onChangePassword} className="space-y-4" noValidate>
          {passwordError && <FormAlert title="Could not change password">{passwordError}</FormAlert>}
          <PasswordInput
            {...passwordForm.register('currentPassword')}
            label="Current password"
            autoComplete="current-password"
            error={passwordForm.formState.errors.currentPassword?.message}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <PasswordInput
              {...passwordForm.register('newPassword')}
              label="New password"
              autoComplete="new-password"
              hint="At least 8 characters with upper, lower and a number."
              error={passwordForm.formState.errors.newPassword?.message}
            />
            <PasswordInput
              {...passwordForm.register('confirmPassword')}
              label="Confirm new password"
              autoComplete="new-password"
              error={passwordForm.formState.errors.confirmPassword?.message}
            />
          </div>
        </form>
      </SettingCard>

      <SettingCard
        title="Active sessions"
        description="Devices currently signed in to your account. Revoke anything you do not recognise."
        icon={<MonitorSmartphone className="h-4 w-4" />}
        footer={
          sessionsStatus === 'ready' && otherSessionCount > 0 ? (
            <div className="flex justify-end">
              <Button
                variant="outline"
                size="sm"
                leftIcon={<LogOut className="h-3.5 w-3.5" />}
                onClick={() => setRevokeTarget({ type: 'others' })}
              >
                Sign out other devices
              </Button>
            </div>
          ) : undefined
        }
      >
        {sessionsStatus === 'loading' ? (
          <div className="space-y-3">
            <Skeleton className="h-16 w-full rounded-xl" />
            <Skeleton className="h-16 w-full rounded-xl" />
          </div>
        ) : sessionsStatus === 'missing' ? (
          <UnavailableNotice

            onRetry={() => setSessionsReloadKey((current) => current + 1)}
          />
        ) : sessionsStatus === 'error' ? (
          <ErrorState
            compact
            title="Could not load sessions"
            message={sessionsError ?? 'We could not load your sessions just now.'}
            onRetry={() => setSessionsReloadKey((current) => current + 1)}
          />
        ) : sessions.length === 0 ? (
          <EmptyState
            icon={<Laptop className="h-5 w-5" />}
            title="No active sessions"
            description="You are not signed in on any other devices right now."
            className="border-0 bg-transparent py-8"
          />
        ) : (
          <div className="divide-y divide-line">
            {sessions.map((session) => (
              <div key={session.id} className="flex items-start gap-3 py-3.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-line/50 text-muted">
                  <Laptop className="h-4 w-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-[13px] font-bold text-ink">{session.device}</p>
                    {session.isCurrent && <Badge variant="success">This device</Badge>}
                  </div>
                  <p className="mt-0.5 truncate text-[11px] text-muted">
                    {session.browser}
                    {session.location ? ` · ${session.location}` : ''}
                    {session.ipAddress ? ` · ${session.ipAddress}` : ''}
                  </p>
                  <p className="mt-0.5 text-[10px] text-muted">
                    Last active {timeAgo(session.lastActiveAt)} · Signed in{' '}
                    {formatDate(session.createdAt, { month: 'short', day: 'numeric', year: 'numeric' })}
                  </p>
                </div>
                {!session.isCurrent && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-danger hover:bg-danger/10"
                    onClick={() => setRevokeTarget({ type: 'one', session })}
                  >
                    Revoke
                  </Button>
                )}
              </div>
            ))}
          </div>
        )}
      </SettingCard>

      <SettingCard
        title="Blocked accounts"
        description="Blocked people cannot find your profile, follow you or interact with your posts."
        icon={<ShieldCheck className="h-4 w-4" />}
      >
        {blockedQuery.status === 'loading' || blockedQuery.status === 'idle' ? (
          <div className="space-y-3">
            <Skeleton className="h-14 w-full rounded-xl" />
            <Skeleton className="h-14 w-full rounded-xl" />
          </div>
        ) : blockedMissing ? (
          <UnavailableNotice

            onRetry={() => void blockedQuery.reload()}
          />
        ) : blockedQuery.status === 'error' ? (
          <ErrorState
            compact
            title="Could not load blocked accounts"
            message={blockedQuery.error ?? 'We could not load this just now.'}
            onRetry={() => void blockedQuery.reload()}
          />
        ) : blockedQuery.items.length === 0 ? (
          <EmptyState
            icon={<UserX className="h-5 w-5" />}
            title="Nobody is blocked"
            description="Accounts you block will appear here so you can unblock them later."
            className="border-0 bg-transparent py-8"
          />
        ) : (
          <>
            <div className="divide-y divide-line">
              {blockedQuery.items.map((blocked) => (
                <div key={blocked.id} className="flex items-center gap-3 py-3">
                  <Link
                    to={`/profile/${blocked.user.username}`}
                    className="shrink-0 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/30"
                    aria-label={`View ${blocked.user.name}`}
                  >
                    <Avatar src={blocked.user.avatarUrl} name={blocked.user.name} size="md" />
                  </Link>
                  <div className="min-w-0 flex-1">
                    <Link
                      to={`/profile/${blocked.user.username}`}
                      className="truncate text-[13px] font-bold text-ink hover:underline"
                    >
                      {blocked.user.name}
                    </Link>
                    <p className="truncate text-[11px] text-muted">@{blocked.user.username}</p>
                    <p className="text-[10px] text-muted">Blocked {timeAgo(blocked.blockedAt)}</p>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    loading={unblockingId === blocked.id}
                    disabled={Boolean(unblockingId) && unblockingId !== blocked.id}
                    onClick={() => void unblock(blocked)}
                  >
                    Unblock
                  </Button>
                </div>
              ))}
            </div>
            <LoadMore
              hasMore={blockedQuery.hasMore}
              loading={blockedQuery.loadingMore}
              onLoadMore={() => void blockedQuery.loadMore()}
              error={blockedQuery.error}
              isEmpty={blockedQuery.items.length === 0}
            />
          </>
        )}
      </SettingCard>

      <SettingCard
        title="Danger zone"
        description="Deactivate temporarily or permanently delete your account."
        icon={<ShieldAlert className="h-4 w-4" />}
        className="border-danger/25"
      >
        <div className="divide-y divide-line">
          <div className="flex flex-col gap-3 py-1 pb-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-bold text-ink">Deactivate account</p>
              <p className="mt-0.5 text-xs leading-relaxed text-muted">
                Hide your profile and content until you sign in again.
              </p>
            </div>
            <Button variant="outline" size="sm" onClick={() => setDeactivateOpen(true)}>
              Deactivate
            </Button>
          </div>
          <div className="flex flex-col gap-3 pt-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-bold text-danger">Delete account</p>
              <p className="mt-0.5 text-xs leading-relaxed text-muted">
                Permanently remove your profile, posts, comments and account data.
              </p>
            </div>
            <Button
              variant="danger"
              size="sm"
              leftIcon={<Trash2 className="h-3.5 w-3.5" />}
              onClick={() => setDeleteOpen(true)}
            >
              Delete account
            </Button>
          </div>
        </div>
      </SettingCard>

      <ConfirmDialog
        open={Boolean(revokeTarget)}
        title={revokeTarget?.type === 'others' ? 'Sign out other devices?' : 'Revoke this session?'}
        description={
          revokeTarget?.type === 'others'
            ? 'Every session except this device will be signed out immediately.'
            : revokeTarget?.type === 'one'
              ? `${revokeTarget.session.device} will be signed out immediately.`
              : ''
        }
        confirmLabel={revokeTarget?.type === 'others' ? 'Sign out others' : 'Revoke session'}
        loading={revoking}
        danger
        onConfirm={() => void confirmRevoke()}
        onClose={() => {
          if (!revoking) setRevokeTarget(null);
        }}
      />

      <Modal
        open={deactivateOpen}
        onClose={closeDeactivate}
        title="Deactivate account"
        description="Your profile will be hidden and you will be signed out. Sign in again to reactivate."
        size="sm"
      >
        <form onSubmit={onDeactivate} className="space-y-4" noValidate>
          {deactivateError && <FormAlert title="Could not deactivate account">{deactivateError}</FormAlert>}
          <PasswordInput
            {...deactivateForm.register('password')}
            label="Confirm your password"
            autoComplete="current-password"
            error={deactivateForm.formState.errors.password?.message}
          />
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={closeDeactivate} disabled={deactivating}>
              Cancel
            </Button>
            <Button type="submit" variant="danger" loading={deactivating}>
              Deactivate account
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={deleteOpen}
        onClose={closeDelete}
        title="Delete account permanently"
        description="This action cannot be undone. Your profile, posts, comments and account data will be removed."
        size="sm"
      >
        <form onSubmit={onDelete} className="space-y-4" noValidate>
          {deleteError && <FormAlert title="Could not delete account">{deleteError}</FormAlert>}
          <PasswordInput
            {...deleteForm.register('password')}
            label="Password"
            autoComplete="current-password"
            error={deleteForm.formState.errors.password?.message}
          />
          <Input
            {...deleteForm.register('confirmation')}
            label="Type DELETE to confirm"
            placeholder="DELETE"
            autoComplete="off"
            error={deleteForm.formState.errors.confirmation?.message}
          />
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={closeDelete} disabled={deleting}>
              Cancel
            </Button>
            <Button type="submit" variant="danger" loading={deleting}>
              Delete permanently
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
