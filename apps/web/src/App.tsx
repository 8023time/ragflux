import { Notifications } from '@mantine/notifications';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import { RouterProvider } from 'react-router';
import { ThemeProvider } from '@/components/ThemeProvider';
import { useAuthBootstrap } from '@/hooks/use-auth-bootstrap';
import { ThemeEnum, THEME_STORAGE_KEY } from '@/constants/common';
import { router } from '@/routes';
import { ApiError } from '@/utils/request';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60, // 1分钟
      gcTime: 1000 * 60 * 5, // 5分钟
      retry: (failureCount, error) => failureCount < 1 && !(error instanceof ApiError),
      retryDelay: 1000, // 重试延迟1秒
      refetchOnWindowFocus: false, // 窗口聚焦时不重新获取
      refetchOnReconnect: false, // 重新连接时不重新获取
    },
    mutations: {
      retry: false, // 失败时不重试
    },
  },
});

function Root({ children }: React.PropsWithChildren) {
  useAuthBootstrap();

  return (
    <>
      {children}
      <Notifications position="top-center" containerWidth={300} />
      <ReactQueryDevtools initialIsOpen={false} />
    </>
  );
}

function RootProvider({ children }: React.PropsWithChildren) {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider defaultTheme={ThemeEnum.Light} storageKey={THEME_STORAGE_KEY}>
        <Root>{children}</Root>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default function AppContainer() {
  return (
    <RootProvider>
      <RouterProvider router={router} />
    </RootProvider>
  );
}
