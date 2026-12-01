import { useState } from 'react';
import type { RetrievalHit } from '@ragflux/shared/retrieval';
import { useGetDatasetParams } from '@/hooks/use-dataset-params';
import { useFetchRetrievalPage } from '@/hooks/use-retrieval-request';

export interface RetrievalListQuery {
  query: string;
  topK: number;
  vectorWeight: number;
  similarityThreshold: number;
}

interface UseRetrievalListResult {
  page: number;
  setPage: (page: number) => void;
  pageSize: number;
  setPageSize: (pageSize: number) => void;
  total: number;
  hits: RetrievalHit[];
  loading: boolean;
  failed: boolean;
  searched: boolean;
  isEmpty: boolean;
}

export function useRetrievalList(criteria: RetrievalListQuery | null, searchId = 0): UseRetrievalListResult {
  const { datasetId = '' } = useGetDatasetParams();
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const criteriaKey = criteria
    ? `${searchId}|${datasetId}|${criteria.query}|${criteria.topK}|${criteria.vectorWeight}|${criteria.similarityThreshold}`
    : '';
  const [trackedKey, setTrackedKey] = useState(criteriaKey);
  const criteriaChanged = trackedKey !== criteriaKey;
  const currentPage = criteriaChanged ? 1 : page;
  if (criteriaChanged) {
    setTrackedKey(criteriaKey);
    setPage(1);
  }

  const request =
    criteria && datasetId
      ? {
          datasetId,
          query: criteria.query,
          topK: criteria.topK,
          vectorWeight: criteria.vectorWeight,
          similarityThreshold: criteria.similarityThreshold,
          page: currentPage,
          pageSize,
        }
      : null;
  const enabled = request !== null;
  const result = useFetchRetrievalPage(request, enabled, searchId);
  const hits = result.data?.data?.items ?? [];
  const total = result.data?.data?.total ?? 0;
  const pending = enabled && result.loading && !result.data;
  const failed = enabled && !pending && result.isError && !result.data?.data;
  const lastPage = Math.max(1, Math.ceil(total / pageSize));
  const pageOutOfRange = enabled && !pending && !failed && total > 0 && hits.length === 0 && currentPage > lastPage;
  const awaitingPage = enabled && result.fetching && !failed && hits.length === 0 && total > 0;
  const loading = pending || pageOutOfRange || awaitingPage;
  const isEmpty = enabled && !pending && !failed && total === 0;
  if (pageOutOfRange) setPage(lastPage);

  return {
    page: currentPage,
    setPage,
    pageSize,
    setPageSize,
    total,
    hits,
    loading,
    failed,
    isEmpty,
    searched: enabled && result.fetched && !failed,
  };
}
