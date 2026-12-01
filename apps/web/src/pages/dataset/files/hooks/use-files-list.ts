import { useState } from 'react';
import type { DocumentView } from '@ragflux/shared/document';
import { useGetDatasetParams } from '@/hooks/use-dataset-params';
import { useFetchDocumentList, useWatchDocumentProgress } from '@/hooks/use-document-request';
import { PIPELINE } from '../status';

interface UseFilesListResult {
  page: number;
  setPage: (page: number) => void;
  pageSize: number;
  setPageSize: (pageSize: number) => void;
  total: number;
  filesList: DocumentView[];
  loading: boolean;
  failed: boolean;
  isEmpty: boolean;
  keyword: string;
  setKeyword: (keyword: string) => void;
}

export function useFilesList(): UseFilesListResult {
  const { datasetId } = useGetDatasetParams();
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [keyword, setKeywordState] = useState('');
  const [datasetKey, setDatasetKey] = useState(datasetId);

  const { data: pageData, pending: queryPending, isError } = useFetchDocumentList();
  const pending = Boolean(datasetId) && queryPending;
  const items = pageData?.data ?? [];
  const failed = !pending && isError && !pageData?.data;
  const activeKeyword = datasetId === datasetKey ? keyword : '';
  const query = activeKeyword.trim().toLowerCase();
  const filtered = query ? items.filter((item) => item.name.toLowerCase().includes(query)) : items;
  const total = filtered.length;
  const lastPage = Math.max(1, Math.ceil(total / pageSize));
  const pageOutOfRange = !pending && !failed && page > lastPage;
  const currentPage = pageOutOfRange ? lastPage : page;
  const filesList = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const isEmpty = !pending && !failed && total === 0;

  useWatchDocumentProgress(items.filter((item) => PIPELINE.has(item.status)).map((item) => item.id));

  if (datasetId !== datasetKey) {
    setDatasetKey(datasetId);
    setPage(1);
    setKeywordState('');
  }

  if (pageOutOfRange) setPage(lastPage);

  function setKeyword(value: string) {
    setKeywordState(value);
    setPage(1);
  }

  return {
    page: currentPage,
    setPage,
    pageSize,
    setPageSize,
    total,
    filesList,
    loading: pending,
    failed,
    isEmpty,
    keyword: activeKeyword,
    setKeyword,
  };
}
