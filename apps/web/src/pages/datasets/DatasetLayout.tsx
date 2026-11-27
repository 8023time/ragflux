import { Outlet } from 'react-router';
import { useGetDatasetParams } from '@/hooks/use-dataset-params';
import { useFetchDocumentList } from '@/hooks/use-document-request';
import { PageContainer } from '@/layout/components/PageContainer';
import { DatasetSidebar } from '@/pages/datasets/components/DatasetSidebar';

export default function DatasetLayout() {
  const { datasetId = '', datasetName = '' } = useGetDatasetParams();
  const { data: documents } = useFetchDocumentList();
  const documentCount = documents?.data?.length ?? 0;

  return (
    <PageContainer>
      <div className="grid size-full grid-cols-[auto_1fr] grid-rows-1">
        <DatasetSidebar datasetId={datasetId} datasetName={datasetName} documentCount={documentCount} />
        <main className="flex min-h-0 min-w-0 flex-col overflow-hidden">
          <Outlet />
        </main>
      </div>
    </PageContainer>
  );
}
