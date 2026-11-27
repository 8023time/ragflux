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
import { ErrorScreen } from '@/components/error-screen';
import { useAuthStore } from '@/stores/auth-store';
import { useIsLogin } from '@/stores/user-info-store';

const paths = {
  Root: '/',
  Login: '/login',
  Chat: '/chat',
  Datasets: '/datasets',
  Documents: '/documents',
  Dataset: '/datasets/:datasetId',
  DatasetRetrieval: '/datasets/:datasetId/retrieval',
  DatasetDetail: '/dataset/:datasetId',
  DatasetFiles: '/dataset/:datasetId/files',
  DatasetSetting: '/dataset/:datasetId/setting',
  DocumentChunks: '/documents/:documentId/chunks',
  UserSetting: '/user-setting',
  UserSettingGeneral: '/user-setting/general',
  UserSettingModels: '/user-setting/models',
  NotFound: '/*',
} as const;

export const routePaths = {
  Root: paths.Root,
  Login: paths.Login,
  Chat: paths.Chat,
  Datasets: paths.Datasets,
  Documents: paths.Documents,
  Dataset: (datasetId: string) => generatePath(paths.Dataset, { datasetId }),
  DatasetDetail: (datasetId: string) => generatePath(paths.DatasetDetail, { datasetId }),
  DatasetRetrieval: (datasetId: string) => generatePath(paths.DatasetRetrieval, { datasetId }),
  DatasetFiles: (datasetId: string) => generatePath(paths.DatasetFiles, { datasetId }),
  DatasetSetting: (datasetId: string) => generatePath(paths.DatasetSetting, { datasetId }),
  DocumentChunks: (documentId: string) => generatePath(paths.DocumentChunks, { documentId }),
  UserSetting: paths.UserSetting,
  UserSettingGeneral: paths.UserSettingGeneral,
  UserSettingModels: paths.UserSettingModels,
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
  if (isLogin) return <Navigate to={paths.Chat} replace />;
  return <Outlet />;
}

function RequireAuth() {
  const { booted } = useAuthStore();
  const isLogin = useIsLogin();
  if (!booted) return <AuthPending />;
  if (!isLogin) return <Navigate to={paths.Login} replace />;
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
      primary={{ to: paths.Root, label: '返回首页' }}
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
    path: paths.Login,
    element: <GuestOnly />,
    children: [
      {
        index: true,
        Component: () => import('@/pages/login/LoginPage'),
      },
    ],
  },
  {
    path: paths.NotFound,
    Component: () => import('@/pages/NotFoundPage'),
  },
  {
    path: paths.Root,
    element: <RequireAuth />,
    children: [
      {
        path: paths.Root,
        Component: () => import('@/layout/RootLayout'),
        children: [
          {
            index: true,
            element: <Navigate to={paths.Chat} replace />,
          },
          {
            path: paths.Chat,
            Component: () => import('@/pages/chat/ChatPage'),
          },
          {
            path: paths.Datasets,
            Component: () => import('@/pages/datasets/DatasetPage'),
          },
          {
            path: paths.Dataset,
            Component: () => import('@/pages/datasets/DatasetLayout'),
            children: [
              {
                index: true,
                Component: () => import('@/pages/dataset/files/FilesPage'),
              },
              {
                path: paths.DatasetRetrieval,
                Component: () => import('@/pages/retrieval/RetrievalPage'),
              },
            ],
          },
          {
            path: paths.DatasetDetail,
            Component: () => import('@/pages/dataset/layout/DatasetLayout'),
            children: [
              {
                path: paths.DatasetFiles,
                Component: () => import('@/pages/dataset/files/FilesPage'),
              },
              {
                path: paths.DatasetSetting,
                Component: () => import('@/pages/dataset/setting/SettingPage'),
              },
            ],
          },
          {
            path: paths.DocumentChunks,
            Component: () => import('@/pages/chunk/ChunkPage'),
          },
          {
            path: paths.UserSetting,
            Component: () => import('@/pages/user-setting/layout/UserSettingLayout'),
            children: [
              {
                index: true,
                element: <Navigate to={paths.UserSettingGeneral} replace />,
              },
              {
                path: paths.UserSettingGeneral,
                Component: () => import('@/pages/user-setting/general/GeneralSettingsPage'),
              },
              {
                path: paths.UserSettingModels,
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
