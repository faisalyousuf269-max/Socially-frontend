import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { ArrowLeft, LogOut, ShieldCheck } from 'lucide-react';
import { Logo } from '@/components/ui/Logo';
import { Avatar } from '@/components/ui/Avatar';
import { adminNav } from '@/config/navigation';
import { useAuthStore } from '@/store/auth.store';
import { cn } from '@/utils/cn';

export function AdminLayout() {
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);
  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      await logout();
    } catch {
      // Local session is cleared by the store even if the API request fails.
    }
    navigate('/admin/login', { replace: true });
  };

  const navClass = ({ isActive }: { isActive: boolean }) =>
    cn(
      'flex min-h-[42px] items-center gap-3 rounded-2xl px-3 py-2.5 text-[13px] font-bold transition-all duration-200',
      isActive
        ? 'border border-brand/15 bg-brand/10 text-brand-deep shadow-[inset_0_1px_0_rgb(255_255_255/0.12)] dark:text-brand'
        : 'border border-transparent text-muted hover:bg-white/55 hover:text-ink dark:hover:bg-white/[0.045]',
    );

  return (
    <div className="min-h-screen bg-canvas lg:pl-[288px]">
      <aside className="hide-scrollbar fixed inset-y-4 left-4 z-40 hidden w-[248px] flex-col overflow-y-auto rounded-[2rem] border border-white/70 bg-white/[0.64] p-4 shadow-lift backdrop-blur-2xl dark:border-white/[0.08] dark:bg-[#080e20]/75 lg:flex">
        <div className="orbit-line absolute inset-x-8 top-0 h-px opacity-80" aria-hidden="true" />
        <div className="flex items-center justify-between px-1">
          <Logo to="/admin/dashboard" />
        </div>
        <div className="mt-4 flex items-center gap-2 rounded-xl border border-brand/20 bg-gradient-to-r from-brand/10 to-accent/[0.06] px-3 py-2">
          <ShieldCheck className="h-4 w-4 text-brand" />
          <span className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-brand-deep dark:text-brand">
            Admin console
          </span>
        </div>

        <nav aria-label="Admin navigation" className="mt-6 space-y-1">
          {adminNav.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink key={item.to} to={item.to} end={item.end} className={navClass}>
                <Icon className="h-[18px] w-[18px]" />
                {item.label}
              </NavLink>
            );
          })}
        </nav>

        <div className="mt-auto space-y-3">
          <Link
            to="/home"
            className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-muted transition-colors hover:bg-line/40 hover:text-ink"
          >
            <ArrowLeft className="h-4 w-4" /> Back to SOCIALY
          </Link>
          {user && (
            <div className="rounded-2xl border border-line bg-canvas/70 p-3">
              <div className="flex items-center gap-2.5">
                <Avatar src={user.avatarUrl} name={user.name} size="sm" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-bold text-ink">{user.name}</p>
                  <p className="truncate text-[10px] text-muted">{user.email}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => void handleLogout()}
                className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-line px-3 py-2 text-[11px] font-semibold text-muted transition-colors hover:border-danger/30 hover:text-danger"
              >
                <LogOut className="h-3.5 w-3.5" /> Sign out
              </button>
            </div>
          )}
        </div>
      </aside>

      <header className="safe-top sticky top-0 z-30 border-b border-white/60 bg-canvas/70 backdrop-blur-2xl dark:border-white/[0.07] lg:hidden">
        <div className="flex h-16 items-center justify-between px-4">
          <Logo to="/admin/dashboard" />
          <div className="flex items-center gap-2">
            {user && <Avatar src={user.avatarUrl} name={user.name} size="sm" />}
            <button
              type="button"
              onClick={() => void handleLogout()}
              className="flex h-9 w-9 items-center justify-center rounded-full text-muted transition-colors hover:bg-line/50 hover:text-ink"
              aria-label="Sign out"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
        <div className="hide-scrollbar flex gap-1 overflow-x-auto px-3 pb-2">
          {adminNav.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  cn(
                    'inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-[11px] font-semibold',
                    isActive ? 'bg-brand/10 text-brand' : 'text-muted',
                  )
                }
              >
                <Icon className="h-3.5 w-3.5" />
                {item.label}
              </NavLink>
            );
          })}
        </div>
      </header>

      <main id="main-content" className="mx-auto w-full max-w-[1240px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        <Outlet />
      </main>
    </div>
  );
}
