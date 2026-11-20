import { useCallback, useRef } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router';
import { DatasetSearchParams } from '@/constants/dataset';
import { Routes } from '@/routes';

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
  const [currentQueryParameters, setSearchParams] = useSearchParams();
  const currentRef = useRef(currentQueryParameters);
  const pendingRef = useRef<URLSearchParams | null>(null);
  currentRef.current = currentQueryParameters;

  const write = useCallback(
    (apply: (params: URLSearchParams) => void, replace = false) => {
      const next = new URLSearchParams(pendingRef.current ?? currentRef.current);
      apply(next);
      pendingRef.current = next;
      setSearchParams(next, { replace });
      queueMicrotask(() => {
        if (pendingRef.current === next) pendingRef.current = null;
      });
    },
    [setSearchParams],
  );

  const setDatasetId = useCallback(
    (datasetId?: string, replace = false) => {
      const params = new URLSearchParams(pendingRef.current ?? currentRef.current);
      const search = params.toString();
      if (!datasetId) {
        navigate(Routes.Datasets, { replace });
        return;
      }
      navigate(`${Routes.Datasets}/${datasetId}${search ? `?${search}` : ''}`, { replace });
    },
    [navigate],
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
