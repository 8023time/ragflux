import { useCallback } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router';
import { DatasetSearchParams } from '@/constants/dataset';
import { useUrlParamsWriter } from '@/hooks/use-url-params-writer';
import { routePaths } from '@/routes';

/** 读取知识库详情页参数：路径里的知识库编号，以及跳转时带上的名称。 */
export function useGetDatasetParams() {
  const { datasetId } = useParams();
  const [currentQueryParameters] = useSearchParams();

  return {
    datasetId: datasetId || undefined,
    datasetName: currentQueryParameters.get(DatasetSearchParams.Name) || undefined,
  };
}

/** 分别设置知识库详情页的知识库编号和名称。 */
export function useDatasetUrlParams() {
  const navigate = useNavigate();
  const { write, getCurrentParams } = useUrlParamsWriter();

  const setDatasetId = useCallback(
    (datasetId?: string, replace = false) => {
      const search = getCurrentParams().toString();
      if (!datasetId) {
        navigate(routePaths.Datasets, { replace });
        return;
      }
      navigate(`${routePaths.Dataset(datasetId)}${search ? `?${search}` : ''}`, { replace });
    },
    [navigate, getCurrentParams],
  );

  const setDatasetName = useCallback(
    (datasetName?: string, replace = false) => {
      write((params) => {
        if (!datasetName) params.delete(DatasetSearchParams.Name);
        else params.set(DatasetSearchParams.Name, datasetName);
      }, replace);
    },
    [write],
  );

  return { setDatasetId, setDatasetName };
}
