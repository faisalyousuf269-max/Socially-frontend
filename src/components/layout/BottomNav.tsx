import { NavLink, useLocation } from 'react-router-dom';
import { useAuthStore } from '@/store/auth.store';
import { useNotificationStore } from '@/store/notification.store';
import { useMessagesStore } from '@/store/messages.store';
import { useUIStore } from '@/store/ui.store';
import { mobileNav } from '@/config/navigation';
import { PlusGlyph } from '@/components/ui/icons';
import { cn } from '@/utils/cn';
import { requestHomeRefresh, requestReelsRefresh } from '@/utils/refresh-events';

export function BottomNav() {
  const user = useAuthStore((state) => state.user);
  const unreadCount = useNotificationStore((state) => state.unreadCount);
  const messageUnreadCount = useMessagesStore((state) => state.unreadCount);
  const openCreateModal = useUIStore((state) => state.openCreateModal);
  const { pathname } = useLocation();

  const items = mobileNav.map((item) =>
    item.to === '/profile/me'
      ? { ...item, to: user ? `/profile/${user.username}` : '/settings', label: 'Profile' }
      : item,
  );

  const isHome = pathname === '/home';
  const isReels = pathname === '/reels' || pathname.startsWith('/reels/');

  const handleNavClick = (event: React.MouseEvent, to: string) => {
    if (to === '/home' && isHome) {
      // Already home: refresh in place and return to the top instead of
      // re-navigating to the same route.
      event.preventDefault();
      requestHomeRefresh();
    }
    if (to === '/reels' && isReels) {
      event.preventDefault();
      requestReelsRefresh();
    }
  };

  return (
    <nav
      aria-label="Mobile navigation"
      className="fixed inset-x-2.5 bottom-[max(0.6rem,env(safe-area-inset-bottom))] z-40 lg:hidden"
    >
      <div className="relative overflow-hidden rounded-[24px] border border-line/80 bg-elevated/[0.88] px-1 pb-1 pt-1 shadow-nav backdrop-blur-2xl backdrop-saturate-150 dark:border-line/70 dark:bg-[#141a22]/[0.93]">
        <div
          className="pointer-events-none absolute inset-x-14 top-0 h-px bg-gradient-to-r from-transparent via-brand/50 to-transparent"
          aria-hidden="true"
        />
        <div className="mx-auto grid max-w-lg grid-cols-7 items-end">
          {items.map((item) => {
            const Icon = item.icon;

            if (item.to === '/create') {
              return (
                <button
                  key={item.to}
                  type="button"
                  onClick={openCreateModal}
                  aria-label="Create"
                  className="group/create -mt-5 flex min-w-0 flex-col items-center justify-end gap-1.5 pb-1.5 focus-visible:outline-none"
                >
                  <span className="relative flex h-11 w-11 items-center justify-center rounded-[15px] bg-[linear-gradient(180deg,#edd8ab_0%,#d9bc85_44%,#c6a166_100%)] text-[#211a0e] shadow-[inset_0_1px_0_rgb(255_255_255/0.45),0_12px_24px_-12px_rgb(var(--brand)/0.7)] ring-[3px] ring-elevated/95 transition-transform duration-200 group-hover/create:scale-[1.04] group-active/create:scale-95">
                    <PlusGlyph size={20} />
                  </span>
                  <span className="truncate px-0.5 text-[8px] font-bold uppercase tracking-[0.08em] text-muted">
                    Create
                  </span>
                </button>
              );
            }

            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={(event) => handleNavClick(event, item.to)}
                className={({ isActive }) =>
                  cn(
                    'group/item relative flex min-w-0 flex-col items-center justify-end gap-[7px] rounded-2xl pb-1.5 pt-2 transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/30',
                    isActive ? 'text-brand' : 'text-muted hover:text-ink',
                  )
                }
              >
                {({ isActive }) => {
                  const ActiveIcon = item.activeIcon ?? item.icon;
                  const badge =
                    item.to === '/notifications'
                      ? unreadCount
                      : item.to === '/messages'
                        ? messageUnreadCount
                        : 0;
                  const label =
                    item.to === '/notifications' ? 'Alerts' : item.label;

                  return (
                    <>
                      <span
                        className={cn(
                          'relative flex h-[30px] w-9 items-center justify-center rounded-[10px] transition-all duration-200',
                          isActive && 'bg-brand/[0.09]',
                        )}
                      >
                        <span className="transition-transform duration-200 group-active/item:scale-90">
                          {isActive ? <ActiveIcon size={21} filled /> : <Icon size={21} />}
                        </span>
                        {badge > 0 && (
                          <span className="absolute -right-0.5 -top-1 flex h-[15px] min-w-[15px] items-center justify-center rounded-full bg-brand px-1 text-[8px] font-extrabold leading-none text-[#1c1509] shadow-[0_0_0_2px_rgb(var(--elevated))]">
                            {badge > 99 ? '99+' : badge}
                          </span>
                        )}
                      </span>
                      <span
                        className={cn(
                          'max-w-full truncate px-0.5 text-[8px] font-semibold tracking-[0.01em] transition-colors',
                          isActive ? 'text-ink' : 'text-muted',
                        )}
                      >
                        {label}
                      </span>
                      <span
                        aria-hidden="true"
                        className={cn(
                          'absolute bottom-[1px] h-[2px] w-3.5 rounded-full bg-brand transition-all duration-300',
                          isActive ? 'scale-x-100 opacity-100' : 'scale-x-0 opacity-0',
                        )}
                      />
                    </>
                  );
                }}
              </NavLink>
            );
          })}
        </div>
      </div>
    </nav>
  );
}
