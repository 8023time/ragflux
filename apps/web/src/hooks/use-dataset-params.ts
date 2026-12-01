import { useParams, useSearchParams } from 'react-router';
import { DatasetSearchParams } from '@/constants/dataset';

/** 读取知识库详情页参数：路径里的知识库编号，以及跳转时带上的名称。 */
export function useGetDatasetParams() {
  const { datasetId } = useParams();
  const [currentQueryParameters] = useSearchParams();

  return {
    datasetId: datasetId || undefined,
    datasetName: currentQueryParameters.get(DatasetSearchParams.Name) || undefined,
  };
}
