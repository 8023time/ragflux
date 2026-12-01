import type { BatchUpdateChunkRequest, UpdateChunkRequest } from '@ragflux/shared/chunk';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import message from '@/components/ui/message';
import { useGetChunkParams } from '@/hooks/use-chunk-params';
import chunkService from '@/services/chunk-service';

const enum ChunkApiAction {
  FetchChunkList = 'fetchChunkList',
  UpdateChunk = 'updateChunk',
  BatchUpdateChunk = 'batchUpdateChunk',
}

export function useFetchChunkList(page: number, pageSize: number) {
  const { documentId } = useGetChunkParams();

  const { data, isFetching, isPending, isError } = useQuery({
    queryKey: [ChunkApiAction.FetchChunkList, documentId, page, pageSize],
    enabled: !!documentId,
    placeholderData: keepPreviousData,
    queryFn: () => chunkService.list(documentId ?? '', { page, pageSize }),
  });

  return { data, loading: isFetching, pending: isPending, isError };
}

export function useUpdateChunk() {
  const queryClient = useQueryClient();

  const { data, isPending, mutateAsync } = useMutation({
    mutationKey: [ChunkApiAction.UpdateChunk],
    mutationFn: (input: { chunkId: string; body: UpdateChunkRequest }) =>
      chunkService.update(input.chunkId, input.body),
    onSuccess: ({ data: chunk }, { body }) => {
      if (!chunk) return;
      message.success('enabled' in body ? (chunk.enabled ? '分块已启用' : '分块已停用') : '分块已保存');
      queryClient.invalidateQueries({ queryKey: [ChunkApiAction.FetchChunkList] });
    },
  });

  return { data, loading: isPending, updateChunk: mutateAsync };
}

export function useBatchUpdateChunks() {
  const queryClient = useQueryClient();

  const { data, isPending, mutateAsync } = useMutation({
    mutationKey: [ChunkApiAction.BatchUpdateChunk],
    mutationFn: (body: BatchUpdateChunkRequest) => chunkService.batchUpdate(body),
    onSuccess: (_result, { enabled }) => {
      message.success(enabled ? '分块已启用' : '分块已停用');
      queryClient.invalidateQueries({ queryKey: [ChunkApiAction.FetchChunkList] });
    },
  });

  return { data, loading: isPending, batchUpdateChunks: mutateAsync };
}
