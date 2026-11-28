import { useNavigate, useLocation } from 'react-router-dom';
import { ChevronDown, LogOut, Menu, Moon, Settings, Sun, UserCircle } from 'lucide-react';
import { useAuthStore } from '@/stores/authStore';
import { resolveTheme, useThemeStore } from '@/stores/themeStore';
import { useUiStore } from '@/stores/uiStore';
import { Avatar } from '@/components/ui/Avatar';
import { Dropdown } from '@/components/ui/Dropdown';
import { NotificationsMenu } from '@/features/notifications/NotificationsMenu';
import { toast } from '@/stores/toastStore';
import { GlobalSearch } from './GlobalSearch';
import { titleForPath } from './navigation';

export function ThemeToggle() {
  const { theme, toggle } = useThemeStore();
  const dark = resolveTheme(theme) === 'dark';
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={dark ? 'Switch to light theme' : 'Switch to dark theme'}
      className="flex h-10 w-10 items-center justify-center rounded-lg text-fg-muted hover:bg-surface-muted hover:text-fg"
    >
      {dark ? <Sun className="h-5 w-5" aria-hidden /> : <Moon className="h-5 w-5" aria-hidden />}
    </button>
  );
}

export function Header() {
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const setMobileNavOpen = useUiStore((s) => s.setMobileNavOpen);
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const name = user ? `${user.firstName} ${user.lastName}` : 'Guest';

  return (
    <header className="sticky top-0 z-20 flex h-header items-center gap-3 border-b border-border bg-surface/90 px-4 backdrop-blur supports-[backdrop-filter]:bg-surface/80 sm:px-6 lg:px-8">
      <button
        type="button"
        onClick={() => setMobileNavOpen(true)}
        className="-ml-1 flex h-10 w-10 items-center justify-center rounded-lg text-fg-muted hover:bg-surface-muted hover:text-fg lg:hidden"
        aria-label="Open navigation"
      >
        <Menu className="h-5 w-5" aria-hidden />
      </button>
      <p className="hidden min-w-[110px] text-lg font-semibold text-fg md:block xl:min-w-[160px]" aria-live="polite">
        {titleForPath(pathname)}
      </p>
      <div className="flex min-w-0 flex-1 justify-center md:justify-start">
        <GlobalSearch />
      </div>
      <div className="flex items-center gap-1">
        <NotificationsMenu />
        <ThemeToggle />
        <Dropdown
          label="Account menu"
          items={[
            { label: 'Profile', icon: <UserCircle />, onSelect: () => navigate('/settings?tab=profile') },
            { label: 'Settings', icon: <Settings />, onSelect: () => navigate('/settings') },
            {
              label: 'Log out',
              icon: <LogOut />,
              danger: true,
              onSelect: () => {
                logout();
                toast.info('Signed out', 'Your demo session has ended.');
                navigate('/login', { replace: true });
              },
            },
          ]}
          trigger={(props) => (
            <button
              {...props}
              type="button"
              aria-label={`Account menu for ${name}`}
              className="ml-1 flex items-center gap-2.5 rounded-lg p-1 pr-2 hover:bg-surface-muted"
            >
              <Avatar name={name} src={user?.avatar} size="sm" />
              <span className="hidden text-left leading-tight lg:block">
                <span className="block max-w-[140px] truncate text-sm font-medium text-fg">{name}</span>
                <span className="block text-xs text-fg-muted">{user?.role}</span>
              </span>
              <ChevronDown className="hidden h-4 w-4 text-fg-muted lg:block" aria-hidden />
            </button>
          )}
        />
      </div>
    </header>
  );
}
