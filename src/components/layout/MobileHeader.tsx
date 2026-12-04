import { Link, NavLink } from 'react-router-dom';
import { Logo } from '@/components/ui/Logo';
import { Avatar } from '@/components/ui/Avatar';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { BellGlyph, SearchGlyph } from '@/components/ui/icons';
import { useAuthStore } from '@/store/auth.store';
import { useNotificationStore } from '@/store/notification.store';
import { cn } from '@/utils/cn';

export function MobileHeader() {
  const user = useAuthStore((state) => state.user);
  const unreadCount = useNotificationStore((state) => state.unreadCount);

  const iconLink =
    'relative flex h-10 w-10 items-center justify-center rounded-full text-muted transition-colors duration-200 hover:bg-ink/[0.05] hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 dark:hover:bg-white/[0.06]';

  return (
    <header className="safe-top sticky top-0 z-30 border-b border-line/70 bg-canvas/[0.82] backdrop-blur-2xl backdrop-saturate-150 lg:hidden">
      <div className="flex h-[60px] items-center justify-between px-4">
        <Logo compact />
        <div className="flex items-center gap-0.5">
          <NavLink
            to="/search"
            aria-label="Search"
            className={({ isActive }) => cn(iconLink, isActive && 'text-brand')}
          >
            <SearchGlyph size={21} />
          </NavLink>
          <NavLink
            to="/notifications"
            aria-label="Notifications"
            className={({ isActive }) => cn(iconLink, isActive && 'text-brand')}
          >
            <BellGlyph size={21} />
            {unreadCount > 0 && (
              <span className="absolute right-1.5 top-1.5 flex h-[15px] min-w-[15px] items-center justify-center rounded-full bg-brand px-1 text-[8px] font-extrabold leading-none text-[#1c1509] shadow-[0_0_0_2px_rgb(var(--canvas))]">
                {unreadCount > 99 ? '99+' : unreadCount}
              </span>
            )}
          </NavLink>
          <ThemeToggle />
          {user && (
            <Link
              to={`/profile/${user.username}`}
              className="ml-1 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/50"
              aria-label="Open your profile"
            >
              <Avatar src={user.avatarUrl} name={user.name} size="sm" ring />
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
