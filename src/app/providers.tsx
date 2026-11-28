import { useEffect, useState, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { applyTheme, useThemeStore } from '@/stores/themeStore';
import { useUiStore } from '@/stores/uiStore';
import { setSimulateErrors } from '@/services/mock/db';
import { ApiError } from '@/services/api/errors';
import { Toaster } from '@/components/feedback/Toaster';

export function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        refetchOnWindowFocus: false,
        retry: (count, error) => !(error instanceof ApiError && error.status === 404) && count < 1,
      },
    },
  });
}

function ThemeSync() {
  const theme = useThemeStore((s) => s.theme);
  useEffect(() => {
    applyTheme(theme);
    if (theme !== 'system') return;
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => applyTheme('system');
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, [theme]);
  return null;
}

function MockNetworkSync() {
  const simulate = useUiStore((s) => s.simulateErrors);
  useEffect(() => setSimulateErrors(simulate), [simulate]);
  return null;
}

export function AppProviders({ children, client }: { children: ReactNode; client?: QueryClient }) {
  const [queryClient] = useState(() => client ?? createQueryClient());
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeSync />
      <MockNetworkSync />
      {children}
      <Toaster />
    </QueryClientProvider>
  );
}
