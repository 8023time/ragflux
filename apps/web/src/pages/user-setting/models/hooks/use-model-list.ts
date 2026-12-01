import { useState } from 'react';
import type { ModelView } from '@ragflux/shared/model';
import { useFetchChatModels, useFetchEmbedModels, useFetchVisionModels } from '@/hooks/use-model-request';
import { ModelTab } from '../contexts/model-tabs-context';

interface UseModelListResult {
  page: number;
  setPage: (page: number) => void;
  pageSize: number;
  setPageSize: (pageSize: number) => void;
  total: number;
  models: ModelView[];
  loading: boolean;
  failed: boolean;
}

export function useModelList(kind: ModelTab): UseModelListResult {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [trackedKind, setTrackedKind] = useState(kind);
  const kindChanged = trackedKind !== kind;
  const currentPage = kindChanged ? 1 : page;
  if (kindChanged) {
    setTrackedKind(kind);
    setPage(1);
  }

  const chat = useFetchChatModels(currentPage, pageSize, kind === ModelTab.Chat);
  const embed = useFetchEmbedModels(currentPage, pageSize, kind === ModelTab.Embedding);
  const vision = useFetchVisionModels(currentPage, pageSize, kind === ModelTab.Vision);
  const active = kind === ModelTab.Chat ? chat : kind === ModelTab.Vision ? vision : embed;
  const models = active.data?.data?.items ?? [];
  const total = active.data?.data?.total ?? 0;
  const pending = active.loading;
  const failed = !pending && active.isError && !active.data?.data;
  const lastPage = Math.max(1, Math.ceil(total / pageSize));
  const pageOutOfRange = !pending && !failed && total > 0 && models.length === 0 && currentPage > lastPage;
  const awaitingPage = active.fetching && !failed && models.length === 0 && total > 0;
  const loading = pending || pageOutOfRange || awaitingPage;
  if (pageOutOfRange) setPage(lastPage);

  return {
    page: currentPage,
    setPage,
    pageSize,
    setPageSize,
    total,
    models,
    loading,
    failed,
  };
}
