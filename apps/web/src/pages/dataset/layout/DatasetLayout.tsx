import { Flex } from '@mantine/core';
import { Navigate, Outlet, useLocation, useParams } from 'react-router';
import { PageContainer } from '@/layout/components/PageContainer';
import { SideBar } from './components/SideBar';
import { routePaths } from '@/routes';

export default function DatasetLayout() {
  const { datasetId = '' } = useParams();
  const { pathname } = useLocation();

  if (datasetId && pathname === routePaths.DatasetDetail(datasetId)) {
    return <Navigate to={routePaths.DatasetFiles(datasetId)} replace />;
  }

  return (
    <Flex direction="row" className="size-full gap-3">
      <SideBar />
      <Flex direction="column" className="min-w-0 flex-1">
        <PageContainer>
          <Outlet />
        </PageContainer>
      </Flex>
    </Flex>
  );
}
