import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  BadgeCheck,
  Check,
  ChevronDown,
  ChevronRight,
  Loader2,
  LogIn,
  Plus,
  ShieldCheck,
  UserPlus,
  X,
} from 'lucide-react';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeletons';
import { useAuthStore } from '@/store/auth.store';
import { toastError, toastSuccess } from '@/store/toast.store';
import { getErrorMessage } from '@/utils/api-error';
import { cn } from '@/utils/cn';
import type { ConnectedAccount } from '@/types/auth';

export function AccountSwitcherSheet() {
  const open = useAuthStore((state) => state.switcherOpen);
  const closeSwitcher = useAuthStore((state) => state.closeSwitcher);
  const user = useAuthStore((state) => state.user);
  const accounts = useAuthStore((state) => state.accounts);
  const accountsStatus = useAuthStore((state) => state.accountsStatus);
  const accountsError = useAuthStore((state) => state.accountsError);
  const switchingAccountId = useAuthStore((state) => state.switchingAccountId);
  const switchAccount = useAuthStore((state) => state.switchAccount);
  const loadAccounts = useAuthStore((state) => state.loadAccounts);
  const navigate = useNavigate();
  const panelRef = useRef<HTMLDivElement>(null);
  const [addOptionsOpen, setAddOptionsOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    setAddOptionsOpen(false);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const frame = window.requestAnimationFrame(() => panelRef.current?.focus());

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !switchingAccountId) closeSwitcher();
    };
    document.addEventListener('keydown', onKeyDown);

    return () => {
      window.cancelAnimationFrame(frame);
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open, switchingAccountId, closeSwitcher]);

  const handleSwitch = async (account: ConnectedAccount) => {
    if (switchingAccountId) return;

    if (account.isActive) {
      closeSwitcher();
      navigate(`/profile/${account.username}`);
      return;
    }

    try {
      const nextUser = await switchAccount(account.id);
      closeSwitcher();
      toastSuccess('Account switched', `You are now using @${nextUser.username}.`);
      navigate(`/profile/${nextUser.username}`, { replace: true });
    } catch (error) {
      toastError('Could not switch account', getErrorMessage(error));
    }
  };

  const addExistingAccount = () => {
    if (switchingAccountId) return;
    closeSwitcher();
    navigate('/accounts/login', { state: { from: '/home', addAccount: true } });
  };

  const createAccount = () => {
    if (switchingAccountId) return;
    closeSwitcher();
    navigate('/accounts/register', { state: { addAccount: true } });
  };

  return createPortal(
    <AnimatePresence>
      {open && user && (
        <motion.div
          key="account-switcher"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-[90] flex items-end justify-center"
        >
          <button
            type="button"
            aria-label="Close account switcher"
            onClick={() => {
              if (!switchingAccountId) closeSwitcher();
            }}
            className="absolute inset-0 bg-[#030612]/65 backdrop-blur-[3px]"
          />

          <motion.div
            ref={panelRef}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            aria-labelledby="account-switcher-title"
            aria-busy={Boolean(switchingAccountId)}
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', stiffness: 380, damping: 36 }}
            className="glass-strong safe-bottom relative z-10 flex max-h-[88dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-[30px] shadow-lift outline-none sm:mb-6 sm:max-w-md sm:rounded-[30px]"
          >
            <div className="mx-auto mt-2.5 h-1.5 w-10 rounded-full bg-line sm:hidden" />

            <header className="flex items-start justify-between gap-4 px-5 pb-3 pt-4 sm:px-6 sm:pt-6">
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-brand">
                  Socialy accounts
                </p>
                <h2 id="account-switcher-title" className="mt-0.5 text-lg font-extrabold text-ink">
                  Switch account
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-muted">
                  {accounts.length > 0
                    ? `${accounts.length} ${accounts.length === 1 ? 'account' : 'accounts'} connected on this device.`
                    : 'Switch instantly between the accounts saved on this device.'}
                </p>
              </div>
              <button
                type="button"
                aria-label="Close"
                onClick={closeSwitcher}
                disabled={Boolean(switchingAccountId)}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-muted transition-colors hover:bg-line/50 hover:text-ink disabled:opacity-50"
              >
                <X className="h-5 w-5" />
              </button>
            </header>

            <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-1">
              {accountsStatus === 'loading' && accounts.length === 0 ? (
                <div className="space-y-2 px-2 pb-2">
                  {[0, 1, 2].map((item) => (
                    <div key={item} className="flex items-center gap-3 rounded-2xl px-2 py-3">
                      <Skeleton className="h-11 w-11 rounded-full" />
                      <div className="flex-1 space-y-2">
                        <Skeleton className="h-3.5 w-32 rounded-full" />
                        <Skeleton className="h-3 w-24 rounded-full" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : accountsStatus === 'error' && accounts.length === 0 ? (
                <div className="mx-2 rounded-2xl border border-danger/20 bg-danger/5 px-4 py-4">
                  <p className="text-sm font-bold text-ink">Could not load saved accounts</p>
                  <p className="mt-1 text-xs text-muted">
                    {accountsError ?? 'Check your connection and try again.'}
                  </p>
                  <Button
                    variant="outline"
                    size="sm"
                    className="mt-3"
                    onClick={() => void loadAccounts()}
                  >
                    Try again
                  </Button>
                </div>
              ) : accounts.length === 0 ? (
                <div className="mx-2 rounded-2xl border border-dashed border-line bg-canvas/40 px-4 py-5 text-center">
                  <p className="text-sm font-bold text-ink">No saved accounts yet</p>
                  <p className="mt-1 text-xs text-muted">
                    Add another SOCIALY account to switch between them here.
                  </p>
                </div>
              ) : (
                <div className="space-y-1.5">
                  {accounts.map((account) => {
                    const isSwitching = switchingAccountId === account.id;
                    return (
                      <button
                        key={account.id}
                        type="button"
                        onClick={() => void handleSwitch(account)}
                        disabled={Boolean(switchingAccountId)}
                        aria-current={account.isActive ? 'true' : undefined}
                        className={cn(
                          'flex w-full items-center gap-3 rounded-2xl border px-3 py-2.5 text-left transition-all disabled:cursor-wait',
                          account.isActive
                            ? 'border-brand/25 bg-gradient-to-r from-brand/[0.10] via-brand/[0.04] to-transparent'
                            : 'border-transparent hover:border-line hover:bg-canvas/60',
                        )}
                      >
                        <span
                          className={cn(
                            'shrink-0 rounded-full transition-shadow',
                            account.isActive ? 'ring-2 ring-brand/45' : 'ring-1 ring-line',
                          )}
                        >
                          <Avatar src={account.avatarUrl} name={account.name} size="md" />
                        </span>

                        <span className="min-w-0 flex-1">
                          <span className="flex items-center gap-1.5">
                            <span className="truncate text-sm font-bold text-ink">
                              {account.name}
                            </span>
                            {account.emailVerified && (
                              <BadgeCheck
                                className="h-4 w-4 shrink-0 text-accent"
                                aria-label="Verified account"
                              />
                            )}
                          </span>
                          <span className="mt-0.5 flex flex-wrap items-center gap-1.5">
                            <span className="truncate text-xs text-muted">@{account.username}</span>
                            {!account.emailVerified && (
                              <Badge variant="danger" size="sm">
                                Email unverified
                              </Badge>
                            )}
                          </span>
                        </span>

                        {isSwitching ? (
                          <span className="flex shrink-0 items-center gap-1.5 pr-1 text-[10px] font-bold uppercase tracking-wider text-brand">
                            <Loader2 className="h-4 w-4 animate-spin" />
                            <span className="hidden sm:inline">Switching</span>
                          </span>
                        ) : account.isActive ? (
                          <span className="flex shrink-0 items-center gap-1.5 pr-1">
                            <span className="brand-gradient flex h-6 w-6 items-center justify-center rounded-full text-[#1a140b] shadow-glow">
                              <Check className="h-3.5 w-3.5" strokeWidth={3} />
                            </span>
                            <span className="hidden text-[10px] font-bold uppercase tracking-wider text-brand sm:inline">
                              Active
                            </span>
                          </span>
                        ) : (
                          <ChevronRight className="h-4 w-4 shrink-0 text-muted/60" />
                        )}
                      </button>
                    );
                  })}
                </div>
              )}

              <div className="mt-2 border-t border-line/70 px-2 pb-1 pt-2.5">
                <button
                  type="button"
                  onClick={() => setAddOptionsOpen((current) => !current)}
                  aria-expanded={addOptionsOpen}
                  aria-controls="add-account-options"
                  disabled={Boolean(switchingAccountId)}
                  className={cn(
                    'flex w-full items-center gap-3 rounded-2xl border border-dashed px-3 py-2.5 text-left transition-colors disabled:cursor-wait disabled:opacity-60',
                    addOptionsOpen
                      ? 'border-brand/40 bg-brand/5'
                      : 'border-line hover:border-brand/35 hover:bg-canvas/50',
                  )}
                >
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-dashed border-brand/35 bg-brand/5 text-brand">
                    <Plus className="h-5 w-5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-bold text-ink">Add account</span>
                    <span className="mt-0.5 block text-xs text-muted">
                      Log in or create another SOCIALY account
                    </span>
                  </span>
                  <ChevronDown
                    className={cn(
                      'h-4 w-4 shrink-0 text-muted transition-transform duration-200',
                      addOptionsOpen && 'rotate-180',
                    )}
                  />
                </button>

                <AnimatePresence initial={false}>
                  {addOptionsOpen && (
                    <motion.div
                      id="add-account-options"
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.2, ease: 'easeOut' }}
                      className="overflow-hidden"
                    >
                      <div className="mt-2 grid gap-2 rounded-2xl border border-line bg-canvas/40 p-2">
                        <button
                          type="button"
                          onClick={addExistingAccount}
                          disabled={Boolean(switchingAccountId)}
                          className="flex items-start gap-3 rounded-xl bg-surface px-3 py-2.5 text-left transition-colors hover:bg-brand/5 disabled:opacity-60"
                        >
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand/10 text-brand">
                            <LogIn className="h-4 w-4" />
                          </span>
                          <span className="min-w-0">
                            <span className="block text-[13px] font-bold text-ink">
                              Log into existing account
                            </span>
                            <span className="mt-0.5 block text-[11px] leading-relaxed text-muted">
                              Connect an account you already own.
                            </span>
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={createAccount}
                          disabled={Boolean(switchingAccountId)}
                          className="flex items-start gap-3 rounded-xl bg-surface px-3 py-2.5 text-left transition-colors hover:bg-brand/5 disabled:opacity-60"
                        >
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent/10 text-accent">
                            <UserPlus className="h-4 w-4" />
                          </span>
                          <span className="min-w-0">
                            <span className="block text-[13px] font-bold text-ink">
                              Create new account
                            </span>
                            <span className="mt-0.5 block text-[11px] leading-relaxed text-muted">
                              Register another SOCIALY account.
                            </span>
                          </span>
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>

            <div className="border-t border-line bg-canvas/40 px-5 pb-[max(0.9rem,env(safe-area-inset-bottom))] pt-3">
              <p className="flex items-center justify-center gap-1.5 text-center text-[10px] font-semibold text-muted">
                <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-success" />
                Each account keeps its own secure HttpOnly session.
              </p>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
