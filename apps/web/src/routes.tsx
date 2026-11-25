import { lazy, memo, Suspense, type ComponentType, type ReactNode } from 'react';
import {
  createBrowserRouter,
  generatePath,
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

/** 路径真相：参数名（:datasetId、:documentId）只在这里定义一次。 */
const paths = {
  root: '/',
  login: '/login',
  chat: '/chat',
  datasets: '/datasets',
  documents: '/documents',
  dataset: '/datasets/:datasetId',
  datasetRetrieval: '/datasets/:datasetId/retrieval',
  documentChunks: '/documents/:documentId/chunks',
  userSetting: '/user-setting',
  userSettingGeneral: '/user-setting/general',
  userSettingModels: '/user-setting/models',
  notFound: '/*',
} as const;

/** 唯一对外暴露的路径出口。静态路径是字符串，带参数的路径是构造器。 */
export const routePaths = {
  root: paths.root,
  login: paths.login,
  chat: paths.chat,
  datasets: paths.datasets,
  documents: paths.documents,
  dataset: (datasetId: string) => generatePath(paths.dataset, { datasetId }),
  datasetRetrieval: (datasetId: string) => generatePath(paths.datasetRetrieval, { datasetId }),
  documentChunks: (documentId: string) => generatePath(paths.documentChunks, { documentId }),
  userSetting: paths.userSetting,
  userSettingGeneral: paths.userSettingGeneral,
  userSettingModels: paths.userSettingModels,
};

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
  if (isLogin) return <Navigate to={paths.chat} replace />;
  return <Outlet />;
}

function RequireAuth() {
  const { booted } = useAuthStore();
  const isLogin = useIsLogin();
  if (!booted) return <AuthPending />;
  if (!isLogin) return <Navigate to={paths.login} replace />;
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
      primary={{ to: paths.root, label: '返回首页' }}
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
    path: paths.login,
    element: <GuestOnly />,
    children: [
      {
        index: true,
        Component: () => import('@/pages/login/LoginPage'),
      },
    ],
  },
  {
    path: paths.notFound,
    Component: () => import('@/pages/NotFoundPage'),
  },
  {
    path: paths.root,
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
            element: <Navigate to={paths.chat} replace />,
          },
          {
            path: paths.chat,
            Component: () => import('@/pages/chat/ChatPage'),
          },
          {
            path: paths.datasets,
            Component: () => import('@/pages/dataset/DatasetPage'),
          },
          {
            path: paths.dataset,
            Component: () => import('@/pages/document/DocumentPage'),
          },
          {
            path: paths.datasetRetrieval,
            Component: () => import('@/pages/retrieval/RetrievalPage'),
          },
          {
            path: paths.documentChunks,
            Component: () => import('@/pages/chunk/ChunkPage'),
          },
          {
            path: paths.userSetting,
            Component: () => import('@/pages/user-setting/layout/UserSettingLayout'),
            children: [
              {
                index: true,
                element: <Navigate to={paths.userSettingGeneral} replace />,
              },
              {
                path: paths.userSettingGeneral,
                Component: () => import('@/pages/user-setting/general/GeneralSettingsPage'),
              },
              {
                path: paths.userSettingModels,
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
