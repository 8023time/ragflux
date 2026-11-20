import type { CreateModelRequest, TestModelRequest } from '@ragflux/shared/model';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import modelService from '@/services/model-service';
import message from '@/components/ui/message';

const enum ModelApiAction {
  FetchEmbedModels = 'fetchEmbedModels',
  FetchVisionModels = 'fetchVisionModels',
  FetchDefaultModels = 'fetchDefaultModels',
  TestEmbedModel = 'testEmbedModel',
  TestVisionModel = 'testVisionModel',
  CreateEmbedModel = 'createEmbedModel',
  CreateVisionModel = 'createVisionModel',
  DeleteEmbedModel = 'deleteEmbedModel',
  DeleteVisionModel = 'deleteVisionModel',
}

export function useFetchEmbedModels() {
  const { data, isPending } = useQuery({
    queryKey: [ModelApiAction.FetchEmbedModels],
    queryFn: () => modelService.listEmbed(),
  });

  return { data, loading: isPending };
}

export function useFetchVisionModels() {
  const { data, isPending } = useQuery({
    queryKey: [ModelApiAction.FetchVisionModels],
    queryFn: () => modelService.listVision(),
  });

  return { data, loading: isPending };
}

export function useFetchDefaultModels() {
  const { data, isPending } = useQuery({
    queryKey: [ModelApiAction.FetchDefaultModels],
    queryFn: () => modelService.listDefaults(),
  });

  return { data, loading: isPending };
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
