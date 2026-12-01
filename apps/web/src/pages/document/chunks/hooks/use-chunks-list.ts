import { useState } from 'react';
import type { ChunkView } from '@ragflux/shared/chunk';
import { useFetchChunkList } from '@/hooks/use-chunk-request';

interface UseChunksListResult {
  page: number;
  setPage: (page: number) => void;
  pageSize: number;
  setPageSize: (pageSize: number) => void;
  total: number;
  chunksList: ChunkView[];
  loading: boolean;
  failed: boolean;
  isEmpty: boolean;
}

export function useChunksList(): UseChunksListResult {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const { data: pageData, pending, loading: fetching, isError } = useFetchChunkList(page, pageSize);
  const chunksList = pageData?.data?.items ?? [];
  const total = pageData?.data?.total ?? 0;
  const failed = !pending && isError && !pageData?.data;
  const lastPage = Math.max(1, Math.ceil(total / pageSize));
  const pageOutOfRange = !pending && !failed && total > 0 && chunksList.length === 0 && page > lastPage;
  const awaitingPage = fetching && !failed && chunksList.length === 0 && total > 0;
  const isEmpty = !pending && !failed && total === 0;
  const loading = pending || pageOutOfRange || awaitingPage;

  if (pageOutOfRange) setPage(lastPage);

  return {
    page,
    setPage,
    pageSize,
    setPageSize,
    total,
    chunksList,
    loading,
    failed,
    isEmpty,
  };
}
