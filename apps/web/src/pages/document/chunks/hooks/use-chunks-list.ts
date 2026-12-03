import { useState } from 'react';
import type { ChunkView } from '@ragflux/shared/chunk';
import { useFetchChunkList } from '@/hooks/use-chunk-request';

const DEFAULT_PAGE_SIZE = 10;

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

/** 列出文档分块。传入目标分块序号时，把初始页定位到包含该分块的页，供「在文档中定位」跳转。 */
export function useChunksList(initialChunkIndex?: number): UseChunksListResult {
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);
  const [page, setPage] = useState(() => initialPage(initialChunkIndex, DEFAULT_PAGE_SIZE));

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

/** 由分块序号（从 1 起）和每页数量计算所在页码。 */
function initialPage(chunkIndex: number | undefined, pageSize: number) {
  if (chunkIndex === undefined || chunkIndex <= 0) return 1;
  return Math.ceil(chunkIndex / pageSize);
}
