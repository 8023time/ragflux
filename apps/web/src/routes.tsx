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
import { RagFluxLoadingState } from '@/components/RagFluxState';
import { ErrorScreen } from '@/components/error-screen';
import { useAuthStore } from '@/stores/auth-store';
import { useIsLogin } from '@/stores/user-info-store';

const paths = {
  Root: '/',
  Login: '/login',
  Chat: '/chat',
  Dataset: '/dataset',
  Datasets: '/datasets',
  DatasetDetail: '/dataset/:datasetId',
  DatasetFiles: '/dataset/:datasetId/files',
  DatasetRetrieval: '/dataset/:datasetId/retrieval',
  DatasetSetting: '/dataset/:datasetId/setting',
  Document: '/document',
  DocumentDetail: '/document/:documentId',
  DocumentChunks: '/document/:documentId/chunks',
  UserSetting: '/user-setting',
  UserSettingProfile: '/user-setting/profile',
  UserSettingModels: '/user-setting/models',
  NotFound: '/*',
} as const;

export const routePaths = {
  Root: paths.Root,
  Login: paths.Login,
  Chat: paths.Chat,
  Dataset: paths.Dataset,
  Datasets: paths.Datasets,
  DatasetDetail: (datasetId: string) => generatePath(paths.DatasetDetail, { datasetId }),
  DatasetFiles: (datasetId: string) => generatePath(paths.DatasetFiles, { datasetId }),
  DatasetRetrieval: (datasetId: string) => generatePath(paths.DatasetRetrieval, { datasetId }),
  DatasetSetting: (datasetId: string) => generatePath(paths.DatasetSetting, { datasetId }),
  Document: paths.Document,
  DocumentDetail: (documentId: string) => generatePath(paths.DocumentDetail, { documentId }),
  DocumentChunks: (documentId: string) => generatePath(paths.DocumentChunks, { documentId }),
  UserSetting: paths.UserSetting,
  UserSettingProfile: paths.UserSettingProfile,
  UserSettingModels: paths.UserSettingModels,
};

function AuthPending() {
  return (
    <div className="flex-1 w-full flex h-full items-center justify-center">
      <RagFluxLoadingState />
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
  fallback: ReactNode = <RagFluxLoadingState className="h-full min-h-40 w-full" />,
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
            Component: () => import('@/pages/datasets/DatasetsPage'),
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
                path: paths.DatasetRetrieval,
                Component: () => import('@/pages/dataset/retrieval/RetrievalPage'),
              },
              {
                path: paths.DatasetSetting,
                Component: () => import('@/pages/dataset/setting/SettingPage'),
              },
            ],
          },
          {
            path: paths.UserSetting,
            Component: () => import('@/pages/user-setting/layout/UserSettingLayout'),
            children: [
              {
                index: true,
                element: <Navigate to={paths.UserSettingProfile} replace />,
              },
              {
                path: paths.UserSettingProfile,
                Component: () => import('@/pages/user-setting/profile/ProfileSettingsPage'),
              },
              {
                path: paths.UserSettingModels,
                Component: () => import('@/pages/user-setting/models/ModelSettingsPage'),
              },
            ],
          },
        ],
      },
      {
        path: paths.Document,
        Component: () => import('@/pages/document/DocumentPage'),
        children: [
          {
            path: paths.DocumentDetail,
            Component: () => import('@/pages/document/detail/DocumentDetailPage'),
          },
          {
            path: paths.DocumentChunks,
            Component: () => import('@/pages/document/chunks/DocumentChunksPage'),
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
