import type { CreateModelRequest, TestModelRequest, UpdateModelRequest } from '@ragflux/shared/model';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import modelService from '@/services/model-service';
import message from '@/components/ui/message';

const enum ModelApiAction {
  FetchChatModels = 'fetchChatModels',
  FetchEmbedModels = 'fetchEmbedModels',
  FetchVisionModels = 'fetchVisionModels',
  TestChatModel = 'testChatModel',
  TestEmbedModel = 'testEmbedModel',
  TestVisionModel = 'testVisionModel',
  CreateChatModel = 'createChatModel',
  CreateEmbedModel = 'createEmbedModel',
  CreateVisionModel = 'createVisionModel',
  UpdateChatModel = 'updateChatModel',
  UpdateEmbedModel = 'updateEmbedModel',
  UpdateVisionModel = 'updateVisionModel',
  DeleteChatModel = 'deleteChatModel',
  DeleteEmbedModel = 'deleteEmbedModel',
  DeleteVisionModel = 'deleteVisionModel',
}

export function useFetchChatModels(page = 1, pageSize = 20, enabled = true) {
  const { data, isPending, isFetching, isError } = useQuery({
    queryKey: [ModelApiAction.FetchChatModels, page, pageSize],
    queryFn: () => modelService.listChat({ page, pageSize }),
    enabled,
    placeholderData: keepPreviousData,
  });

  return { data, loading: isPending, fetching: isFetching, isError };
}

export function useFetchEmbedModels(page = 1, pageSize = 20, enabled = true) {
  const { data, isPending, isFetching, isError } = useQuery({
    queryKey: [ModelApiAction.FetchEmbedModels, page, pageSize],
    queryFn: () => modelService.listEmbed({ page, pageSize }),
    enabled,
    placeholderData: keepPreviousData,
  });

  return { data, loading: isPending, fetching: isFetching, isError };
}

export function useFetchVisionModels(page = 1, pageSize = 20, enabled = true) {
  const { data, isPending, isFetching, isError } = useQuery({
    queryKey: [ModelApiAction.FetchVisionModels, page, pageSize],
    queryFn: () => modelService.listVision({ page, pageSize }),
    enabled,
    placeholderData: keepPreviousData,
  });

  return { data, loading: isPending, fetching: isFetching, isError };
}

export function useTestChatModel() {
  const {
    data,
    isPending: loading,
    mutateAsync,
  } = useMutation({
    mutationKey: [ModelApiAction.TestChatModel],
    mutationFn: (body: TestModelRequest) => modelService.testChat(body),
    onSuccess: () => {
      message.success('连接成功');
    },
  });

  return { data, loading, testChatModel: mutateAsync };
}

export function useTestEmbedModel() {
  const {
    data,
    isPending: loading,
    mutateAsync,
  } = useMutation({
    mutationKey: [ModelApiAction.TestEmbedModel],
    mutationFn: (body: TestModelRequest) => modelService.testEmbed(body),
    onSuccess: () => {
      message.success('连接成功');
    },
  });

  return { data, loading, testEmbedModel: mutateAsync };
}

export function useTestVisionModel() {
  const {
    data,
    isPending: loading,
    mutateAsync,
  } = useMutation({
    mutationKey: [ModelApiAction.TestVisionModel],
    mutationFn: (body: TestModelRequest) => modelService.testVision(body),
    onSuccess: () => {
      message.success('连接成功');
    },
  });

  return { data, loading, testVisionModel: mutateAsync };
}

export function useCreateChatModel() {
  const queryClient = useQueryClient();

  const {
    data,
    isPending: loading,
    mutateAsync,
  } = useMutation({
    mutationKey: [ModelApiAction.CreateChatModel],
    mutationFn: (body: CreateModelRequest) => modelService.createChat(body),
    onSuccess: () => {
      message.success('对话模型已添加');
      queryClient.invalidateQueries({ queryKey: [ModelApiAction.FetchChatModels] });
    },
  });

  return { data, loading, createChatModel: mutateAsync };
}

export function useCreateEmbedModel() {
  const queryClient = useQueryClient();

  const {
    data,
    isPending: loading,
    mutateAsync,
  } = useMutation({
    mutationKey: [ModelApiAction.CreateEmbedModel],
    mutationFn: (body: CreateModelRequest) => modelService.createEmbed(body),
    onSuccess: () => {
      message.success('嵌入模型已添加');
      queryClient.invalidateQueries({ queryKey: [ModelApiAction.FetchEmbedModels] });
    },
  });

  return { data, loading, createEmbedModel: mutateAsync };
}

export function useCreateVisionModel() {
  const queryClient = useQueryClient();

  const {
    data,
    isPending: loading,
    mutateAsync,
  } = useMutation({
    mutationKey: [ModelApiAction.CreateVisionModel],
    mutationFn: (body: CreateModelRequest) => modelService.createVision(body),
    onSuccess: () => {
      message.success('视觉模型已添加');
      queryClient.invalidateQueries({ queryKey: [ModelApiAction.FetchVisionModels] });
    },
  });

  return { data, loading, createVisionModel: mutateAsync };
}

export function useUpdateChatModel() {
  const queryClient = useQueryClient();

  const {
    data,
    isPending: loading,
    mutateAsync,
  } = useMutation({
    mutationKey: [ModelApiAction.UpdateChatModel],
    mutationFn: ({ id, body }: { id: string; body: UpdateModelRequest }) => modelService.updateChat(id, body),
    onSuccess: () => {
      message.success('对话模型已更新');
      queryClient.invalidateQueries({ queryKey: [ModelApiAction.FetchChatModels] });
    },
  });

  return { data, loading, updateChatModel: mutateAsync };
}

export function useUpdateEmbedModel() {
  const queryClient = useQueryClient();

  const {
    data,
    isPending: loading,
    mutateAsync,
  } = useMutation({
    mutationKey: [ModelApiAction.UpdateEmbedModel],
    mutationFn: ({ id, body }: { id: string; body: UpdateModelRequest }) => modelService.updateEmbed(id, body),
    onSuccess: () => {
      message.success('嵌入模型已更新');
      queryClient.invalidateQueries({ queryKey: [ModelApiAction.FetchEmbedModels] });
    },
  });

  return { data, loading, updateEmbedModel: mutateAsync };
}

export function useUpdateVisionModel() {
  const queryClient = useQueryClient();

  const {
    data,
    isPending: loading,
    mutateAsync,
  } = useMutation({
    mutationKey: [ModelApiAction.UpdateVisionModel],
    mutationFn: ({ id, body }: { id: string; body: UpdateModelRequest }) => modelService.updateVision(id, body),
    onSuccess: () => {
      message.success('视觉模型已更新');
      queryClient.invalidateQueries({ queryKey: [ModelApiAction.FetchVisionModels] });
    },
  });

  return { data, loading, updateVisionModel: mutateAsync };
}

export function useDeleteChatModel() {
  const queryClient = useQueryClient();

  const {
    data,
    isPending: loading,
    mutateAsync,
  } = useMutation({
    mutationKey: [ModelApiAction.DeleteChatModel],
    mutationFn: (id: string) => modelService.deleteChat(id),
    onSuccess: () => {
      message.success('对话模型已删除');
      queryClient.invalidateQueries({ queryKey: [ModelApiAction.FetchChatModels] });
    },
  });

  return { data, loading, deleteChatModel: mutateAsync };
}

export function useDeleteEmbedModel() {
  const queryClient = useQueryClient();

  const {
    data,
    isPending: loading,
    mutateAsync,
  } = useMutation({
    mutationKey: [ModelApiAction.DeleteEmbedModel],
    mutationFn: (id: string) => modelService.deleteEmbed(id),
    onSuccess: () => {
      message.success('嵌入模型已删除');
      queryClient.invalidateQueries({ queryKey: [ModelApiAction.FetchEmbedModels] });
    },
  });

  return { data, loading, deleteEmbedModel: mutateAsync };
}

export function useDeleteVisionModel() {
  const queryClient = useQueryClient();

  const {
    data,
    isPending: loading,
    mutateAsync,
  } = useMutation({
    mutationKey: [ModelApiAction.DeleteVisionModel],
    mutationFn: (id: string) => modelService.deleteVision(id),
    onSuccess: () => {
      message.success('视觉模型已删除');
      queryClient.invalidateQueries({ queryKey: [ModelApiAction.FetchVisionModels] });
    },
  });

  return { data, loading, deleteVisionModel: mutateAsync };
}
