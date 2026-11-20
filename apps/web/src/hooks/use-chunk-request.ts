import type { UpdateChunkRequest } from '@ragflux/shared/chunk';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import message from '@/components/ui/message';
import { useGetChunkParams } from '@/hooks/use-chunk-params';
import chunkService from '@/services/chunk-service';

const enum ChunkApiAction {
  FetchChunkList = 'fetchChunkList',
  UpdateChunk = 'updateChunk',
}

export function useFetchChunkList() {
  const { documentId } = useGetChunkParams();

  const { data, isFetching } = useQuery({
    queryKey: [ChunkApiAction.FetchChunkList, documentId],
    enabled: !!documentId,
    queryFn: () => chunkService.list(documentId ?? ''),
  });

  return { data, loading: isFetching };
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
