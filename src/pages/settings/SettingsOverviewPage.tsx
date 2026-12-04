import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  KeyRound,
  LogOut,
  Moon,
  Palette,
  ShieldCheck,
  Sun,
  UserPlus,
  UserRound,
  UsersRound,
} from 'lucide-react';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeletons';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { FormAlert } from '@/components/ui/FormAlert';
import { SettingCard } from '@/components/settings/SettingCard';
import { UnavailableNotice } from '@/components/settings/UnavailableNotice';
import { useAuthStore } from '@/store/auth.store';
import { useUIStore } from '@/store/ui.store';
import { toastError, toastSuccess } from '@/store/toast.store';
import { settingsService } from '@/services/settings.service';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { getErrorMessage, normalizeApiError } from '@/utils/api-error';
import type { ThemePreference } from '@/types/settings';
import { cn } from '@/utils/cn';

const shortcuts = [
  {
    title: 'Edit profile',
    description: 'Photo, name, bio and website',
    to: '/settings/edit-profile',
    icon: UserRound,
  },
  {
    title: 'Privacy',
    description: 'Account visibility and interactions',
    to: '/settings/privacy',
    icon: ShieldCheck,
  },
  {
    title: 'Security',
    description: 'Password, sessions and devices',
    to: '/settings/security',
    icon: KeyRound,
  },
];

export default function SettingsOverviewPage() {
  useDocumentTitle('Settings');
  const user = useAuthStore((state) => state.user);
  const accounts = useAuthStore((state) => state.accounts);
  const logout = useAuthStore((state) => state.logout);
  const openSwitcher = useAuthStore((state) => state.openSwitcher);
  const theme = useUIStore((state) => state.theme);
  const setTheme = useUIStore((state) => state.setTheme);
  const navigate = useNavigate();

  const [logoutOpen, setLogoutOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [loading, setLoading] = useState(true);
  const [missing, setMissing] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError(null);
    setMissing(false);

    settingsService
      .getPreferences()
      .then((preferences) => {
        if (!active) return;
        setTheme(preferences.theme);
      })
      .catch((error) => {
        if (!active) return;
        const status = normalizeApiError(error).status;
        if (status === 404 || status === 501) {
          setMissing(true);
        } else {
          setLoadError(getErrorMessage(error));
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [reloadKey, setTheme]);

  const handleLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      const remaining = await logout();
      setLogoutOpen(false);
      if (remaining) {
        toastSuccess('Signed out', `Continuing as @${remaining.username}.`);
        navigate(`/profile/${remaining.username}`, { replace: true });
      } else {
        toastSuccess('Signed out', 'You have been logged out of SOCIALY.');
        navigate('/login', { replace: true });
      }
    } catch (error) {
      toastError('Could not log out', getErrorMessage(error));
    } finally {
      setLoggingOut(false);
    }
  };

  const saveTheme = async (nextTheme: ThemePreference) => {
    setSaving(true);
    try {
      await settingsService.updateTheme(nextTheme);
      toastSuccess('Appearance updated', 'Your theme preference has been saved to your account.');
    } catch (error) {
      const status = normalizeApiError(error).status;
      if (status === 404 || status === 501) {
        setMissing(true);
        toastError('Theme sync unavailable', 'Your appearance is saved on this device for now.');
      } else {
        toastError('Could not save theme', getErrorMessage(error));
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <SettingCard
        title="Your account"
        description="The identity currently signed in to this session."
        icon={<UserRound className="h-4 w-4" />}
      >
        {user ? (
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <Avatar src={user.avatarUrl} name={user.name} size="lg" ring />
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <p className="truncate text-sm font-bold text-ink">{user.name}</p>
                  {user.emailVerified ? (
                    <Badge variant="success">Verified</Badge>
                  ) : (
                    <Badge variant="danger">Email unverified</Badge>
                  )}
                </div>
                <p className="truncate text-xs text-muted">@{user.username}</p>
                <p className="truncate text-xs text-muted">{user.email}</p>
                {accounts.length > 1 && (
                  <p className="mt-1 text-[10px] font-bold uppercase tracking-wider text-brand">
                    {accounts.length} accounts connected on this device
                  </p>
                )}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                leftIcon={<UsersRound className="h-3.5 w-3.5" />}
                onClick={openSwitcher}
              >
                Switch account
              </Button>
              <Button
                variant="ghost"
                size="sm"
                leftIcon={<UserPlus className="h-3.5 w-3.5" />}
                onClick={() => navigate('/accounts/login', { state: { addAccount: true } })}
              >
                Add account
              </Button>
              <Button variant="outline" size="sm" onClick={() => navigate('/settings/edit-profile')}>
                Edit profile
              </Button>
            </div>
          </div>
        ) : (
          <Skeleton className="h-16 w-full" />
        )}
      </SettingCard>

      <SettingCard
        title="Appearance"
        description="Choose how SOCIALY looks on this device. The preference is also saved to your account when supported."
        icon={<Palette className="h-4 w-4" />}
        footer={
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-[11px] text-muted">Light and dark themes are available across every page.</p>
            <Button
              size="sm"
              onClick={() => void saveTheme(theme)}
              loading={saving}
              disabled={missing || loading}
            >
              Save preference
            </Button>
          </div>
        }
      >
        {loading ? (
          <div className="grid grid-cols-2 gap-3">
            <Skeleton className="h-20 rounded-2xl" />
            <Skeleton className="h-20 rounded-2xl" />
          </div>
        ) : missing ? (
          <UnavailableNotice
            description="Theme still works on this device. Account-wide syncing will be available soon."
            onRetry={() => setReloadKey((current) => current + 1)}
          />
        ) : loadError ? (
          <FormAlert title="Could not load appearance">
            {loadError}{' '}
            <button
              type="button"
              className="font-bold underline"
              onClick={() => setReloadKey((current) => current + 1)}
            >
              Try again
            </button>
          </FormAlert>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            {[
              { value: 'light' as const, label: 'Light', icon: Sun },
              { value: 'dark' as const, label: 'Dark', icon: Moon },
            ].map((option) => {
              const Icon = option.icon;
              const selected = theme === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setTheme(option.value)}
                  aria-pressed={selected}
                  className={cn(
                    'flex items-center gap-3 rounded-2xl border px-4 py-4 text-left transition-colors',
                    selected
                      ? 'border-brand/40 bg-brand/5'
                      : 'border-line bg-canvas/30 hover:bg-line/20',
                  )}
                >
                  <span
                    className={cn(
                      'flex h-9 w-9 items-center justify-center rounded-xl',
                      selected ? 'bg-brand/15 text-brand' : 'bg-line/50 text-muted',
                    )}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                  <span>
                    <span className="block text-[13px] font-bold text-ink">{option.label}</span>
                    <span className="text-[10px] text-muted">
                      {option.value === 'light' ? 'Warm and bright' : 'Low-light friendly'}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </SettingCard>

      <div className="grid gap-3 sm:grid-cols-3">
        {shortcuts.map((shortcut) => {
          const Icon = shortcut.icon;
          return (
            <button
              key={shortcut.to}
              type="button"
              onClick={() => navigate(shortcut.to)}
              className="surface-card group flex items-start gap-3 p-4 text-left transition-colors hover:border-brand/30"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand/10 text-brand">
                <Icon className="h-4 w-4" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-1 text-[13px] font-bold text-ink">
                  {shortcut.title}
                  <ArrowRight className="h-3.5 w-3.5 opacity-0 transition-opacity group-hover:opacity-100" />
                </span>
                <span className="mt-0.5 block text-[11px] leading-relaxed text-muted">
                  {shortcut.description}
                </span>
              </span>
            </button>
          );
        })}
      </div>

      <SettingCard
        title="Sign out"
        description="Log out of this account on this device. Your other saved accounts stay connected."
        icon={<LogOut className="h-4 w-4" />}
        className="border-danger/20"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-bold text-ink">Log out of @{user?.username ?? 'this account'}</p>
            <p className="mt-0.5 text-xs leading-relaxed text-muted">
              {accounts.length > 1
                ? 'You will be switched to another connected account.'
                : 'You will be returned to the sign-in screen.'}
            </p>
          </div>
          <Button
            variant="danger"
            size="sm"
            leftIcon={<LogOut className="h-3.5 w-3.5" />}
            onClick={() => setLogoutOpen(true)}
            disabled={!user}
          >
            Log out
          </Button>
        </div>
      </SettingCard>

      <ConfirmDialog
        open={logoutOpen}
        title="Log out of this account?"
        description={
          accounts.length > 1
            ? `@${user?.username ?? 'this account'} will be signed out on this device and you will continue with another connected account. Your other accounts will not be signed out.`
            : 'You will be signed out on this device and returned to the sign-in screen.'
        }
        confirmLabel="Log out"
        loading={loggingOut}
        danger
        onConfirm={() => void handleLogout()}
        onClose={() => {
          if (!loggingOut) setLogoutOpen(false);
        }}
      />
    </div>
  );
}
