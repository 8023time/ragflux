import { useState } from 'react';
import { useFetchDatasetList } from '@/hooks/use-dataset-request';
import type { DatasetListItem } from '@ragflux/shared/dataset';

interface UseDatasetsListResult {
  page: number;
  setPage: (page: number) => void;
  pageSize: number;
  setPageSize: (pageSize: number) => void;
  total: number;
  datasetsList: DatasetListItem[];
  loading: boolean;
  failed: boolean;
  isEmpty: boolean;
}

export function useDatasetsList(): UseDatasetsListResult {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);

  const { data: pageData, pending, loading: fetching, isError } = useFetchDatasetList(page, pageSize);
  const datasetsList = pageData?.data?.items ?? [];
  const total = pageData?.data?.total ?? 0;
  const failed = !pending && isError && !pageData?.data;
  const lastPage = Math.max(1, Math.ceil(total / pageSize));
  const pageOutOfRange = !pending && !failed && total > 0 && datasetsList.length === 0 && page > lastPage;
  const awaitingPage = fetching && !failed && datasetsList.length === 0 && total > 0;
  const isEmpty = !pending && !failed && total === 0;
  const loading = pending || pageOutOfRange || awaitingPage;

  if (pageOutOfRange) setPage(lastPage);

  return {
    page,
    setPage,
    pageSize,
    setPageSize,
    total,
    datasetsList,
    loading,
    failed,
    isEmpty,
  };
}
