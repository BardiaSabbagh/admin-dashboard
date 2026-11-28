import { Suspense, useEffect, useState } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Sidebar } from '@/components/layout/Sidebar';
import { Header } from '@/components/layout/Header';
import { ErrorBoundary } from '@/components/feedback/ErrorBoundary';
import { Spinner } from '@/components/feedback/States';
import { useAuthStore } from '@/stores/authStore';
import { useUiStore } from '@/stores/uiStore';
import { queryKeys } from '@/services/api/queryKeys';
import { settingsService } from '@/features/settings/services/settingsService';
import { setFormatConfig } from '@/utils/format';
import { cn } from '@/utils/cn';

/** Applies store currency / timezone to all formatters and re-renders content when they change. */
function useFormatSettings() {
  const { data } = useQuery({ queryKey: queryKeys.settings, queryFn: () => settingsService.get(), staleTime: Infinity });
  const [version, setVersion] = useState('default');
  useEffect(() => {
    if (!data) return;
    setFormatConfig({ currency: data.general.currency, timeZone: data.general.timezone });
    setVersion(`${data.general.currency}-${data.general.timezone}`);
  }, [data]);
  return version;
}

export function AppLayout() {
  const user = useAuthStore((s) => s.user);
  const collapsed = useUiStore((s) => s.sidebarCollapsed);
  const location = useLocation();
  const formatVersion = useFormatSettings();

  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;

  return (
    <div className="min-h-screen bg-background">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[90] focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:text-white"
      >
        Skip to content
      </a>
      <Sidebar />
      <div className={cn('flex min-h-screen min-w-0 flex-col transition-[padding] duration-200', collapsed ? 'lg:pl-sidebar-collapsed' : 'lg:pl-sidebar')}>
        <Header />
        <main id="main-content" tabIndex={-1} className="min-w-0 flex-1 px-4 py-6 focus:outline-none sm:px-6 lg:p-8">
          <ErrorBoundary resetKey={location.pathname}>
            <Suspense fallback={<Spinner label="Loading page" className="py-24" />}>
              <div key={formatVersion} className="mx-auto w-full max-w-[1600px]">
                <Outlet />
              </div>
            </Suspense>
          </ErrorBoundary>
        </main>
      </div>
    </div>
  );
}
