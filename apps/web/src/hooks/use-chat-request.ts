import type { CreateSessionRequest, UpdateSessionRequest } from '@ragflux/shared/session';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';
import message from '@/components/ui/message';
import { useGetChatSearchParams } from '@/hooks/use-chat-params';
import chatService from '@/services/chat-service';

const enum ChatApiAction {
  FetchSessionList = 'fetchSessionList',
  FetchSessionMessages = 'fetchSessionMessages',
  CreateSession = 'createSession',
  RenameSession = 'renameSession',
  DeleteSession = 'deleteSession',
}

export function useFetchSessionList() {
  const { datasetId } = useGetChatSearchParams();

  const { data, isFetching, refetch } = useQuery({
    queryKey: [ChatApiAction.FetchSessionList, datasetId],
    enabled: !!datasetId,
    queryFn: () => chatService.list({ datasetId }),
  });

  return {
    data,
    loading: isFetching,
    refetch,
  };
}

export function useFetchSessionMessages() {
  const { sessionId, isNew } = useGetChatSearchParams();

  const { data, isFetching, refetch } = useQuery({
    queryKey: [ChatApiAction.FetchSessionMessages, sessionId],
    queryFn: () => {
      if (!sessionId) throw new Error('会话编号缺失');
      return chatService.messages(sessionId);
    },
    enabled: !!sessionId && !isNew,
  });

  return {
    data,
    loading: isFetching,
    refetch,
  };
}

export function useReloadSessionList() {
  const queryClient = useQueryClient();
  const { datasetId } = useGetChatSearchParams();

  return useCallback(() => {
    return queryClient.invalidateQueries({ queryKey: [ChatApiAction.FetchSessionList, datasetId] });
  }, [datasetId, queryClient]);
}

export function useCreateSession() {
  const queryClient = useQueryClient();

  const { data, isPending, mutateAsync } = useMutation({
    mutationKey: [ChatApiAction.CreateSession],
    mutationFn: (body: CreateSessionRequest) => chatService.create(body),
    onSuccess: (_session, { datasetId }) => {
      queryClient.invalidateQueries({ queryKey: [ChatApiAction.FetchSessionList, datasetId] });
    },
  });

  return { data, loading: isPending, createSession: mutateAsync };
}

export function useRenameSession() {
  const queryClient = useQueryClient();
  const { datasetId } = useGetChatSearchParams();

  const { data, isPending, mutateAsync } = useMutation({
    mutationKey: [ChatApiAction.RenameSession],
    mutationFn: (input: { sessionId: string; body: UpdateSessionRequest }) =>
      chatService.rename(input.sessionId, input.body),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [ChatApiAction.FetchSessionList, datasetId] });
    },
  });

  return { data, loading: isPending, renameSession: mutateAsync };
}

export function useDeleteSession() {
  const queryClient = useQueryClient();
  const { datasetId } = useGetChatSearchParams();

  const { data, isPending, mutateAsync } = useMutation({
    mutationKey: [ChatApiAction.DeleteSession],
    mutationFn: (sessionId: string) => chatService.delete(sessionId),
    onSuccess: (_result, sessionId) => {
      message.success('会话已删除');
      queryClient.invalidateQueries({ queryKey: [ChatApiAction.FetchSessionList, datasetId] });
      queryClient.removeQueries({ queryKey: [ChatApiAction.FetchSessionMessages, sessionId] });
    },
  });

  return { data, loading: isPending, deleteSession: mutateAsync };
}
