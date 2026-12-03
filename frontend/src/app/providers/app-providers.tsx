import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useEffect, useState, type ReactNode } from 'react';
import { Toaster, TooltipProvider } from '@/components';
import { ThemeProvider } from '@/hooks';
import { refreshAccessToken } from '@/lib/api/client';
import { ApiError } from '@/lib/api/error-handler';
import { useAuthStore } from '@/stores/auth-store';

function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 20_000,
        gcTime: 5 * 60_000,
        refetchOnWindowFocus: false,
        retry: (failureCount, error) => {
          if (error instanceof ApiError && error.statusCode >= 400 && error.statusCode < 500) {
            return false;
          }
          return failureCount < 1;
        },
      },
    },
  });
}

function AuthBootstrap({ children }: { children: ReactNode }) {
  const status = useAuthStore((state) => state.status);
  const setUnauthenticated = useAuthStore((state) => state.setUnauthenticated);

  useEffect(() => {
    if (status !== 'initializing') {
      return;
    }
    let active = true;
    void refreshAccessToken().then((token) => {
      if (active && !token) {
        setUnauthenticated();
      }
    });
    return () => {
      active = false;
    };
  }, [status, setUnauthenticated]);

  return <>{children}</>;
}

export function AppProviders({ children }: { children: ReactNode }) {
  const [queryClient] = useState(createQueryClient);

  return (
    <ThemeProvider>
      <QueryClientProvider client={queryClient}>
        <TooltipProvider delayDuration={150}>
          <AuthBootstrap>
            {children}
            <Toaster />
          </AuthBootstrap>
        </TooltipProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );
}
