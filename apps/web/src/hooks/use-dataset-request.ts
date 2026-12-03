import type { CreateDatasetRequest, UpdateDatasetRequest } from '@ragflux/shared/dataset';
import { keepPreviousData, useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useMemo } from 'react';
import datasetService from '@/services/dataset-service';
import message from '@/components/ui/message';
import { showRequestError } from '@/utils/request';

const enum DatasetApiAction {
  FetchDatasetList = 'fetchDatasetList',
  FetchDataset = 'fetchDataset',
  CreateDataset = 'createDataset',
  UpdateDataset = 'updateDataset',
  DeleteDataset = 'deleteDataset',
}

/** 查询失败且不在刷新中时弹一次错误提示。 */
function useDatasetErrorToast(error: unknown, isError: boolean, isFetching: boolean, errorUpdatedAt: number) {
  useEffect(() => {
    if (!isError || isFetching) return;
    showRequestError(error, '知识库加载失败');
  }, [error, errorUpdatedAt, isError, isFetching]);
}

export function useFetchDatasetList(page: number, pageSize: number) {
  const { data, isFetching, isPending, isError, error, errorUpdatedAt, refetch } = useQuery({
    queryKey: [DatasetApiAction.FetchDatasetList, page, pageSize],
    queryFn: () => datasetService.list({ page, pageSize }, { skipGlobalErrorToast: true }),
    placeholderData: keepPreviousData,
  });

  useDatasetErrorToast(error, isError, isFetching, errorUpdatedAt);

  return { data, loading: isFetching, pending: isPending, isError, refetch };
}

export function useFetchDataset(datasetId: string) {
  const { data, isFetching, isPending, isError, error, errorUpdatedAt } = useQuery({
    queryKey: [DatasetApiAction.FetchDataset, datasetId],
    queryFn: () => datasetService.detail(datasetId),
    enabled: Boolean(datasetId),
  });

  useDatasetErrorToast(error, isError, isFetching, errorUpdatedAt);

  return { data, loading: isPending, isError };
}

const DATASET_LIST_PAGE_LIMIT = 100;

/** 聊天下拉需要全部知识库。列表接口每页最多 100 条，这里按页把后面的接上。 */
export function useFetchAllDatasets() {
  const {
    data,
    isFetching,
    isFetchingNextPage,
    isError,
    error,
    errorUpdatedAt,
    hasNextPage,
    fetchNextPage,
    isPending,
  } = useInfiniteQuery({
    queryKey: [DatasetApiAction.FetchDatasetList, 'all', DATASET_LIST_PAGE_LIMIT],
    queryFn: ({ pageParam }) =>
      datasetService.list({ page: pageParam, pageSize: DATASET_LIST_PAGE_LIMIT }, { skipGlobalErrorToast: true }),
    initialPageParam: 1,
    getNextPageParam: (lastPage) => {
      const page = lastPage.data;
      if (!page || page.items.length === 0 || page.page * page.pageSize >= page.total) return undefined;
      return page.page + 1;
    },
  });

  useDatasetErrorToast(error, isError, isFetching, errorUpdatedAt);

  useEffect(() => {
    if (!hasNextPage || isFetchingNextPage || isError) return;
    fetchNextPage();
  }, [fetchNextPage, hasNextPage, isError, isFetchingNextPage]);

  const items = useMemo(() => data?.pages.flatMap((page) => page.data?.items ?? []) ?? [], [data]);

  return { items, loading: isPending || isFetching };
}

export function useCreateDataset() {
  const queryClient = useQueryClient();

  const { data, isPending, mutateAsync } = useMutation({
    mutationKey: [DatasetApiAction.CreateDataset],
    mutationFn: (body: CreateDatasetRequest) => datasetService.create(body),
    onSuccess: () => {
      message.success('知识库创建成功');
      queryClient.invalidateQueries({ queryKey: [DatasetApiAction.FetchDatasetList] });
    },
  });

  return { data, loading: isPending, createDataset: mutateAsync };
}

export function useUpdateDataset() {
  const queryClient = useQueryClient();

  const { data, isPending, mutateAsync } = useMutation({
    mutationKey: [DatasetApiAction.UpdateDataset],
    mutationFn: (input: { datasetId: string; body: UpdateDatasetRequest }) =>
      datasetService.update(input.datasetId, input.body),
    onSuccess: () => {
      message.success('知识库更新成功');
      queryClient.invalidateQueries({ queryKey: [DatasetApiAction.FetchDatasetList] });
      queryClient.invalidateQueries({ queryKey: [DatasetApiAction.FetchDataset] });
    },
  });

  return { data, loading: isPending, updateDataset: mutateAsync };
}

export function useDeleteDataset() {
  const queryClient = useQueryClient();

  const { data, isPending, mutateAsync } = useMutation({
    mutationKey: [DatasetApiAction.DeleteDataset],
    mutationFn: (datasetId: string) => datasetService.delete(datasetId),
    onSuccess: () => {
      message.success('知识库删除成功');
      queryClient.invalidateQueries({ queryKey: [DatasetApiAction.FetchDatasetList] });
    },
  });

  return { data, loading: isPending, deleteDataset: mutateAsync };
}
