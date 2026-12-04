import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  ChevronUp,
  LayoutDashboard,
  Moon,
  Settings,
  ShieldCheck,
  Sun,
  UserRound,
  UserPlus,
  UsersRound,
} from 'lucide-react';
import { Logo } from '@/components/ui/Logo';
import { Avatar } from '@/components/ui/Avatar';
import { Dropdown, DropdownItem } from '@/components/ui/Dropdown';
import { primaryNav, secondaryNav } from '@/config/navigation';
import { useAuthStore } from '@/store/auth.store';
import { useNotificationStore } from '@/store/notification.store';
import { useMessagesStore } from '@/store/messages.store';
import { useUIStore } from '@/store/ui.store';
import { cn } from '@/utils/cn';
import { requestHomeRefresh, requestReelsRefresh } from '@/utils/refresh-events';

export function Sidebar() {
  const user = useAuthStore((state) => state.user);
  const openSwitcher = useAuthStore((state) => state.openSwitcher);
  const unreadCount = useNotificationStore((state) => state.unreadCount);
  const messageUnreadCount = useMessagesStore((state) => state.unreadCount);
  const theme = useUIStore((state) => state.theme);
  const toggleTheme = useUIStore((state) => state.toggleTheme);
  const openCreateModal = useUIStore((state) => state.openCreateModal);
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const isAdmin = user?.role === 'admin' || user?.role === 'super_admin';
  const profilePath = user ? `/profile/${user.username}` : '/settings';

  const navClass = ({ isActive }: { isActive: boolean }) =>
    cn(
      'group/nav relative flex h-11 items-center gap-3 rounded-xl pl-3 pr-2.5 text-[13px] font-semibold tracking-[-0.005em] transition-all duration-200',
      isActive
        ? 'bg-brand/[0.095] text-ink'
        : 'text-muted hover:bg-ink/[0.04] hover:text-ink dark:hover:bg-white/[0.045]',
    );

  const iconClass = (isActive: boolean) =>
    cn(
      'flex h-[26px] w-[26px] shrink-0 items-center justify-center transition-colors duration-200',
      isActive ? 'text-brand' : 'text-muted/90 group-hover/nav:text-ink',
    );

  const rail = (isActive: boolean) =>
    isActive ? (
      <span
        aria-hidden="true"
        className="absolute left-0 top-1/2 h-5 w-[2px] -translate-y-1/2 rounded-full bg-brand shadow-[0_0_12px_rgb(var(--brand)/0.55)]"
      />
    ) : null;

  return (
    <aside className="hide-scrollbar fixed inset-y-3 left-3 z-40 hidden w-[258px] flex-col overflow-y-auto rounded-[24px] border border-line/80 bg-elevated/[0.82] px-3 py-4 shadow-nav backdrop-blur-2xl backdrop-saturate-150 dark:border-line/70 dark:bg-[#141a22]/[0.86] lg:flex">
      <div
        className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-brand/60 to-transparent"
        aria-hidden="true"
      />
      <div className="px-2 pt-1">
        <Logo />
      </div>

      <p className="eyebrow mt-7 px-3 text-[9px] text-muted/70">Navigate</p>

      <nav aria-label="Main navigation" className="mt-2 space-y-0.5">
        {primaryNav.map((item) => {
          const Icon = item.icon;
          const ActiveIcon = item.activeIcon ?? item.icon;
          const isNotifications = item.to === '/notifications';
          const isMessages = item.to === '/messages';
          const badge = isNotifications ? unreadCount : isMessages ? messageUnreadCount : 0;

          if (item.to === '/create') {
            return (
              <button
                key={item.to}
                type="button"
                onClick={openCreateModal}
                className="group/create relative my-2 flex h-11 w-full items-center gap-3 overflow-hidden rounded-xl bg-[linear-gradient(180deg,#edd8ab_0%,#d9bc85_44%,#c6a166_100%)] pl-3 pr-3 text-[13px] font-bold text-[#211a0e] shadow-[inset_0_1px_0_rgb(255_255_255/0.42),0_12px_26px_-16px_rgb(var(--brand)/0.65)] transition-all duration-200 hover:brightness-[1.04] hover:shadow-[inset_0_1px_0_rgb(255_255_255/0.5),0_16px_30px_-16px_rgb(var(--brand)/0.7)] active:brightness-[0.97] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand/25"
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 -left-1/3 w-1/3 bg-gradient-to-r from-transparent via-white/40 to-transparent opacity-0 transition-opacity duration-300 group-hover/create:animate-sheen-sweep group-hover/create:opacity-100"
                />
                <span className="relative flex h-[26px] w-[26px] items-center justify-center">
                  <Icon size={20} strokeWidth={2} />
                </span>
                <span className="relative">Create</span>
                <span className="relative ml-auto font-display text-[15px] leading-none opacity-55">+</span>
              </button>
            );
          }

          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={navClass}
              onClick={(event) => {
                if (item.to === '/home' && pathname === '/home') {
                  event.preventDefault();
                  requestHomeRefresh();
                }
                if (item.to === '/reels' && (pathname === '/reels' || pathname.startsWith('/reels/'))) {
                  event.preventDefault();
                  requestReelsRefresh();
                }
              }}
            >
              {({ isActive }) => (
                <>
                  {rail(isActive)}
                  <span className={iconClass(isActive)}>
                    {isActive ? <ActiveIcon size={20} filled /> : <Icon size={20} />}
                    {badge > 0 && (
                      <span className="absolute -right-1.5 -top-1 flex h-[15px] min-w-[15px] items-center justify-center rounded-full bg-brand px-1 text-[8.5px] font-extrabold leading-none text-[#1c1509] shadow-[0_0_0_2px_rgb(var(--elevated))]">
                        {badge > 99 ? '99+' : badge}
                      </span>
                    )}
                  </span>
                  <span className="truncate">{item.label}</span>
                  {isActive && (
                    <span className="ml-auto h-1 w-1 rounded-full bg-brand/80" aria-hidden="true" />
                  )}
                </>
              )}
            </NavLink>
          );
        })}
      </nav>

      <div className="mx-3 my-5 h-px bg-gradient-to-r from-transparent via-line-strong/70 to-transparent" />

      <nav aria-label="Secondary navigation" className="space-y-0.5">
        <NavLink to={profilePath} className={navClass}>
          {({ isActive }) => (
            <>
              {rail(isActive)}
              <span className={iconClass(isActive)}>
                {isActive ? <UserRound className="h-[19px] w-[19px]" /> : <UserRound className="h-[19px] w-[19px]" />}
              </span>
              <span>Profile</span>
            </>
          )}
        </NavLink>
        {secondaryNav.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink key={item.to} to={item.to} className={navClass}>
              {({ isActive }) => (
                <>
                  {rail(isActive)}
                  <span className={iconClass(isActive)}>
                    <Icon size={19} />
                  </span>
                  <span>{item.label}</span>
                </>
              )}
            </NavLink>
          );
        })}
        {isAdmin && (
          <NavLink to="/admin/dashboard" className={navClass}>
            {({ isActive }) => (
              <>
                {rail(isActive)}
                <span className={iconClass(isActive)}>
                  <ShieldCheck size={19} />
                </span>
                <span>Admin console</span>
              </>
            )}
          </NavLink>
        )}
      </nav>

      <div className="mt-auto pt-6">
        <div className="rounded-2xl border border-line/80 bg-elevated-2/60 p-1.5 dark:bg-white/[0.03]">
          {user && (
            <Dropdown
              label="Account menu"
              align="left"
              className="w-full"
              trigger={
                <span className="flex w-full items-center gap-2.5 rounded-xl p-1.5 pr-2 text-left transition-colors hover:bg-ink/[0.04] dark:hover:bg-white/[0.05]">
                  <Avatar src={user.avatarUrl} name={user.name} size="sm" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[12.5px] font-bold leading-tight text-ink">
                      {user.name}
                    </span>
                    <span className="mt-0.5 block truncate text-[10px] leading-tight text-muted">
                      @{user.username}
                    </span>
                  </span>
                  <ChevronUp className="h-3.5 w-3.5 shrink-0 text-muted" />
                </span>
              }
            >
              <DropdownItem onClick={() => navigate(`/profile/${user.username}`)}>
                <UserRound className="h-4 w-4" /> View profile
              </DropdownItem>
              <DropdownItem onClick={openSwitcher}>
                <UsersRound className="h-4 w-4" /> Switch account
              </DropdownItem>
              <DropdownItem
                onClick={() => navigate('/accounts/login', { state: { addAccount: true } })}
              >
                <UserPlus className="h-4 w-4" /> Add account
              </DropdownItem>
              <DropdownItem onClick={() => navigate('/settings')}>
                <Settings className="h-4 w-4" /> Settings
              </DropdownItem>
              <DropdownItem onClick={toggleTheme}>
                {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
                {theme === 'dark' ? 'Light theme' : 'Dark theme'}
              </DropdownItem>
              {isAdmin && (
                <DropdownItem onClick={() => navigate('/admin/dashboard')}>
                  <LayoutDashboard className="h-4 w-4" /> Admin console
                </DropdownItem>
              )}
            </Dropdown>
          )}
        </div>

        <div className="mt-3 flex items-center justify-between px-2 pb-1">
          <span className="text-[8.5px] font-bold uppercase tracking-[0.2em] text-muted/60">
            Socialy © {new Date().getFullYear()}
          </span>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            className="flex h-6 w-6 items-center justify-center rounded-full text-muted/70 transition-colors hover:bg-ink/[0.05] hover:text-ink dark:hover:bg-white/[0.06]"
          >
            {theme === 'dark' ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>
    </aside>
  );
}
