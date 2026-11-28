import { useEffect } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { ChevronsLeft, ChevronsRight, ShoppingBag, X } from 'lucide-react';
import { useUiStore } from '@/stores/uiStore';
import { Tooltip } from '@/components/ui/Tooltip';
import { cn } from '@/utils/cn';
import { NAV_ITEMS } from './navigation';

function Brand({ collapsed }: { collapsed: boolean }) {
  return (
    <div className={cn('flex h-header shrink-0 items-center gap-2.5 border-b border-border px-5', collapsed && 'justify-center px-0')}>
      <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-white">
        <ShoppingBag className="h-5 w-5" aria-hidden />
      </span>
      {!collapsed && (
        <span className="min-w-0 leading-tight">
          <span className="block truncate text-sm font-semibold text-fg">Commerce</span>
          <span className="block truncate text-xs text-fg-muted">Admin Dashboard</span>
        </span>
      )}
    </div>
  );
}

function NavItems({ collapsed, onNavigate }: { collapsed: boolean; onNavigate?: () => void }) {
  return (
    <nav aria-label="Main navigation" className="scrollbar-thin flex-1 overflow-y-auto px-3 py-4">
      <ul className="space-y-1">
        {NAV_ITEMS.map(({ label, to, icon: Icon }) => (
          <li key={to}>
            <Tooltip content={label} side="right" disabled={!collapsed}>
              <NavLink
                to={to}
                onClick={onNavigate}
                aria-label={collapsed ? label : undefined}
                className={({ isActive }) =>
                  cn(
                    'group flex h-10 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors',
                    collapsed && 'justify-center px-0',
                    isActive ? 'bg-primary-soft/70 text-primary-fg' : 'text-fg-muted hover:bg-surface-muted hover:text-fg',
                  )
                }
              >
                <Icon className="h-[18px] w-[18px] shrink-0" aria-hidden />
                {!collapsed && <span className="truncate">{label}</span>}
              </NavLink>
            </Tooltip>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export function Sidebar() {
  const { sidebarCollapsed, toggleSidebar, mobileNavOpen, setMobileNavOpen } = useUiStore();
  const location = useLocation();

  // Close the mobile drawer on navigation.
  useEffect(() => setMobileNavOpen(false), [location.pathname, setMobileNavOpen]);

  useEffect(() => {
    if (!mobileNavOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setMobileNavOpen(false);
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [mobileNavOpen, setMobileNavOpen]);

  return (
    <>
      {/* Desktop sidebar */}
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-30 hidden flex-col border-r border-border bg-surface transition-[width] duration-200 lg:flex',
          sidebarCollapsed ? 'w-sidebar-collapsed' : 'w-sidebar',
        )}
      >
        <Brand collapsed={sidebarCollapsed} />
        <NavItems collapsed={sidebarCollapsed} />
        <div className="border-t border-border p-3">
          <button
            type="button"
            onClick={toggleSidebar}
            aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-expanded={!sidebarCollapsed}
            className={cn(
              'flex h-9 w-full items-center gap-2 rounded-lg px-3 text-sm text-fg-muted hover:bg-surface-muted hover:text-fg',
              sidebarCollapsed && 'justify-center px-0',
            )}
          >
            {sidebarCollapsed ? <ChevronsRight className="h-4 w-4" aria-hidden /> : <ChevronsLeft className="h-4 w-4" aria-hidden />}
            {!sidebarCollapsed && 'Collapse'}
          </button>
        </div>
      </aside>

      {/* Mobile drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Navigation">
          <div className="absolute inset-0 animate-fade-in bg-slate-900/50" onClick={() => setMobileNavOpen(false)} aria-hidden />
          <aside className="relative flex h-full w-72 max-w-[85vw] animate-slide-in flex-col border-r border-border bg-surface">
            <Brand collapsed={false} />
            <button
              type="button"
              onClick={() => setMobileNavOpen(false)}
              className="absolute right-3 top-5 rounded-lg p-2 text-fg-muted hover:bg-surface-muted hover:text-fg"
              aria-label="Close navigation"
              autoFocus
            >
              <X className="h-4 w-4" />
            </button>
            <NavItems collapsed={false} onNavigate={() => setMobileNavOpen(false)} />
          </aside>
        </div>
      )}
    </>
  );
}
