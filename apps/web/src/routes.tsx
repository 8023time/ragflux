import { lazy, memo, Suspense, type ComponentType, type ReactNode } from 'react';
import {
  createBrowserRouter,
  isRouteErrorResponse,
  Navigate,
  Outlet,
  useRouteError,
  type RouteObject,
} from 'react-router';
import { Loading } from '@/components/loading';
import { ErrorScreen, AppErrorBoundary } from '@/components/error-screen/ErrorScreen';
import RootLayout from '@/layout/RootLayout';
import { useAuthStore } from '@/stores/auth-store';
import { useIsLogin } from '@/stores/user-info-store';

export enum Routes {
  Root = '/',
  Login = '/login',
  Chat = '/chat',
  Datasets = '/datasets',
  Documents = '/documents',
  Chunks = '/chunks',
  Retrieval = '/retrieval',
  Dataset = `${Routes.Datasets}/:datasetId`,
  DatasetRetrieval = `${Routes.Datasets}/:datasetId${Routes.Retrieval}`,
  DocumentChunks = `${Routes.Documents}/:documentId${Routes.Chunks}`,
  UserSetting = '/user-setting',
  UserSettingGeneral = `${Routes.UserSetting}/general`,
  UserSettingModels = `${Routes.UserSetting}/models`,
  NotFound = '/*',
}

function AuthPending() {
  return (
    <div className="flex-1 w-full flex h-full items-center justify-center">
      <Loading />
    </div>
  );
}

function GuestOnly() {
  const { booted } = useAuthStore();
  const isLogin = useIsLogin();
  if (!booted) return <AuthPending />;
  if (isLogin) return <Navigate to={Routes.Chat} replace />;
  return <Outlet />;
}

function RequireAuth() {
  const { booted } = useAuthStore();
  const isLogin = useIsLogin();
  if (!booted) return <AuthPending />;
  if (!isLogin) return <Navigate to={Routes.Login} replace />;
  return <Outlet />;
}

function RouteFallback() {
  const error = useRouteError();
  const extra = isRouteErrorResponse(error) ? String(error.status) : undefined;
  return (
    <ErrorScreen
      title="页面没有加载出来"
      description="再试一次。如果还是不行，回到首页。"
      extra={extra}
      primary={{ to: Routes.Root, label: '返回首页' }}
      secondary={{ label: '重新加载', onClick: () => window.location.reload() }}
    />
  );
}

type PageImporter = () => Promise<{ default: ComponentType }>;

type LazyRouteConfig = Omit<RouteObject, 'Component' | 'children'> & {
  Component?: PageImporter;
  children?: LazyRouteConfig[];
};

const withLazyRoute = (
  importer: PageImporter,
  fallback: ReactNode = <Loading className="h-full min-h-40 w-full" />,
) => {
  const LazyComponent = lazy(importer);
  const Wrapped = () => (
    <Suspense fallback={fallback}>
      <LazyComponent />
    </Suspense>
  );
  Wrapped.displayName = `LazyRoute(${LazyComponent.name || 'Component'})`;
  return import.meta.env.DEV ? Wrapped : memo(Wrapped);
};

const routeConfigOptions: LazyRouteConfig[] = [
  {
    path: Routes.Login,
    element: <GuestOnly />,
    children: [
      {
        index: true,
        Component: () => import('@/pages/login/LoginPage'),
      },
    ],
  },
  {
    path: Routes.NotFound,
    Component: () => import('@/pages/NotFoundPage'),
  },
  {
    path: Routes.Root,
    element: <RequireAuth />,
    children: [
      {
        element: (
          <AppErrorBoundary>
            <RootLayout />
          </AppErrorBoundary>
        ),
        children: [
          {
            index: true,
            element: <Navigate to={Routes.Chat} replace />,
          },
          {
            path: Routes.Chat,
            Component: () => import('@/pages/chat/ChatPage'),
          },
          {
            path: Routes.Datasets,
            Component: () => import('@/pages/dataset/DatasetPage'),
          },
          {
            path: Routes.Dataset,
            Component: () => import('@/pages/document/DocumentPage'),
          },
          {
            path: Routes.DatasetRetrieval,
            Component: () => import('@/pages/retrieval/RetrievalPage'),
          },
          {
            path: Routes.DocumentChunks,
            Component: () => import('@/pages/chunk/ChunkPage'),
          },
          {
            path: Routes.UserSetting,
            Component: () => import('@/pages/user-setting/layout/UserSettingLayout'),
            children: [
              {
                index: true,
                element: <Navigate to={Routes.UserSettingGeneral} replace />,
              },
              {
                path: Routes.UserSettingGeneral,
                Component: () => import('@/pages/user-setting/general/GeneralSettingsPage'),
              },
              {
                path: Routes.UserSettingModels,
                Component: () => import('@/pages/user-setting/models/ModelSettingsPage'),
              },
            ],
          },
        ],
      },
    ],
  },
];

const wrapRoutes = (routes: LazyRouteConfig[]): RouteObject[] => {
  return routes.map((item) => {
    const { Component, children, ...rest } = item;
    const next: RouteObject = { ...rest, errorElement: <RouteFallback /> };
    if (Component) {
      next.Component = withLazyRoute(Component);
    }
    if (children) {
      next.children = wrapRoutes(children);
    }
    return next;
  });
};

export const router = createBrowserRouter(wrapRoutes(routeConfigOptions));
