import { NavLink, Outlet } from 'react-router-dom';
import { PageHeader } from '@/components/ui/PageHeader';
import { settingsNav } from '@/config/navigation';
import { cn } from '@/utils/cn';

export function SettingsLayout() {
  return (
    <div className="mx-auto w-full max-w-[820px]">
      <PageHeader
        eyebrow="Your account"
        title="Settings"
        description="Manage how you show up, who can reach you, and how your account stays secure."
      />

      <nav
        aria-label="Settings navigation"
        className="glass hide-scrollbar mt-6 flex gap-1 overflow-x-auto rounded-2xl p-1"
      >
        {settingsNav.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                cn(
                  'inline-flex min-h-[40px] shrink-0 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-3 py-2.5 text-[12px] font-semibold transition-all duration-200',
                  isActive
                    ? 'brand-gradient text-[#1a140b] shadow-glow'
                    : 'text-muted hover:bg-brand/[0.07] hover:text-ink',
                )
              }
            >
              <Icon className="h-3.5 w-3.5" strokeWidth={1.8} />
              {item.label}
            </NavLink>
          );
        })}
      </nav>

      <div className="mt-6 pb-4">
        <Outlet />
      </div>
    </div>
  );
}
