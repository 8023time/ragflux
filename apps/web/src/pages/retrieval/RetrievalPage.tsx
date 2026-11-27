import { useGetDatasetParams } from '@/hooks/use-dataset-params';
import { useRetrieval } from '@/pages/retrieval/use-retrieval';
import { RetrievalTest } from '@/pages/retrieval/components/RetrievalTest';

export default function RetrievalPage() {
  const { datasetId = '', datasetName = '' } = useGetDatasetParams();
  const state = useRetrieval(datasetId, datasetName);
  return <RetrievalTest {...state} />;
}
