import type { ApiResponse } from '@ragflux/shared/common';
import type {
  AbortMultipartRequest,
  CheckUploadRequest,
  CompleteMultipartRequest,
  CreateUploadUrlRequest,
  DocumentProgress,
  DocumentView,
  InitMultipartRequest,
  ListMultipartPartsRequest,
  RegisterDocumentRequest,
  SignMultipartPartsRequest,
  UpdateDocumentRequest,
} from '@ragflux/shared/document';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useMemo, useRef } from 'react';
import message from '@/components/ui/message';
import { useGetDatasetParams } from '@/hooks/use-dataset-params';
import documentService from '@/services/document-service';

const enum DocumentApiAction {
  FetchDocumentList = 'fetchDocumentList',
  FetchDocumentDetail = 'fetchDocumentDetail',
  CreateUploadUrl = 'createUploadUrl',
  CheckUpload = 'checkUpload',
  InitMultipart = 'initMultipart',
  SignMultipartParts = 'signMultipartParts',
  ListMultipartParts = 'listMultipartParts',
  CompleteMultipart = 'completeMultipart',
  AbortMultipart = 'abortMultipart',
  RegisterDocument = 'registerDocument',
  PreviewDocument = 'previewDocument',
  DownloadDocument = 'downloadDocument',
  StopDocument = 'stopDocument',
  ParseDocument = 'parseDocument',
  UpdateDocument = 'updateDocument',
  DeleteDocument = 'deleteDocument',
  UploadToStorage = 'uploadToStorage',
  FetchDocumentProgress = 'fetchDocumentProgress',
}

export function useFetchDocumentList() {
  const { datasetId } = useGetDatasetParams();

  const { data, isFetching, isPending, isError } = useQuery({
    queryKey: [DocumentApiAction.FetchDocumentList, datasetId],
    enabled: !!datasetId,
    queryFn: () => documentService.list(datasetId ?? ''),
  });

  return { data, loading: isFetching || isPending, pending: isPending, isError };
}

export function useDocumentListCache() {
  const queryClient = useQueryClient();
  const { datasetId } = useGetDatasetParams();

  const reload = useCallback(() => {
    return queryClient.refetchQueries({ queryKey: [DocumentApiAction.FetchDocumentList, datasetId] });
  }, [datasetId, queryClient]);

  const patchProgress = useCallback(
    (progress: DocumentProgress[]) => {
      queryClient.setQueryData<ApiResponse<DocumentView[]> | undefined>(
        [DocumentApiAction.FetchDocumentList, datasetId],
        (current) => {
          if (!current?.data) return current;
          return {
            ...current,
            data: current.data.map((item) => {
              const next = progress.find((row) => row.id === item.id);
              return next ? { ...item, status: next.status, progress: next.progress, lastError: next.lastError } : item;
            }),
          };
        },
      );
    },
    [datasetId, queryClient],
  );

  const replaceDocument = useCallback(
    (next: DocumentView) => {
      queryClient.setQueryData<ApiResponse<DocumentView[]> | undefined>(
        [DocumentApiAction.FetchDocumentList, datasetId],
        (current) => {
          if (!current?.data) return current;
          return { ...current, data: current.data.map((item) => (item.id === next.id ? next : item)) };
        },
      );
    },
    [datasetId, queryClient],
  );

  return { reload, patchProgress, replaceDocument };
}

export function useFetchDocumentDetail(documentId?: string) {
  const { data, isPending } = useQuery({
    queryKey: [DocumentApiAction.FetchDocumentDetail, documentId],
    enabled: !!documentId,
    queryFn: () => documentService.get(documentId ?? ''),
  });

  return { data, loading: isPending };
}

export function useUploadToStorage() {
  const { isPending: loading, mutateAsync } = useMutation({
    mutationKey: [DocumentApiAction.UploadToStorage],
    mutationFn: (input: {
      uploadUrl: string;
      body: Blob;
      signal?: AbortSignal;
      onProgress?: (loaded: number, total: number) => void;
    }) => documentService.putToStorage(input.uploadUrl, input.body, input),
    onError: (error) => {
      if (error instanceof DOMException && error.name === 'AbortError') return;
      message.error(error instanceof Error && error.message ? error.message : '文件上传失败');
    },
  });

  return { loading, uploadToStorage: mutateAsync };
}

export function useCreateUploadUrl() {
  const { data, isPending, mutateAsync } = useMutation({
    mutationKey: [DocumentApiAction.CreateUploadUrl],
    mutationFn: (body: CreateUploadUrlRequest) => documentService.createUploadUrl(body),
  });

  return { data, loading: isPending, createUploadUrl: mutateAsync };
}

export function useCheckUpload() {
  const { mutateAsync } = useMutation({
    mutationKey: [DocumentApiAction.CheckUpload],
    mutationFn: (body: CheckUploadRequest) => documentService.checkUpload(body),
  });

  return { checkUpload: mutateAsync };
}

export function useInitMultipart() {
  const { mutateAsync } = useMutation({
    mutationKey: [DocumentApiAction.InitMultipart],
    mutationFn: (body: InitMultipartRequest) => documentService.initMultipart(body),
  });

  return { initMultipart: mutateAsync };
}

export function useSignMultipartParts() {
  const { mutateAsync } = useMutation({
    mutationKey: [DocumentApiAction.SignMultipartParts],
    mutationFn: (body: SignMultipartPartsRequest) => documentService.signMultipartParts(body),
  });

  return { signMultipartParts: mutateAsync };
}

export function useListMultipartParts() {
  const { mutateAsync } = useMutation({
    mutationKey: [DocumentApiAction.ListMultipartParts],
    mutationFn: (body: ListMultipartPartsRequest) => documentService.listMultipartParts(body),
  });

  return { listMultipartParts: mutateAsync };
}

export function useCompleteMultipart() {
  const { mutateAsync } = useMutation({
    mutationKey: [DocumentApiAction.CompleteMultipart],
    mutationFn: (body: CompleteMultipartRequest) => documentService.completeMultipart(body),
  });

  return { completeMultipart: mutateAsync };
}

export function useAbortMultipart() {
  const { mutateAsync } = useMutation({
    mutationKey: [DocumentApiAction.AbortMultipart],
    mutationFn: (body: AbortMultipartRequest) => documentService.abortMultipart(body),
  });

  return { abortMultipart: mutateAsync };
}

export function useRegisterDocument() {
  const queryClient = useQueryClient();
  const { datasetId } = useGetDatasetParams();

  const { data, isPending, mutateAsync } = useMutation({
    mutationKey: [DocumentApiAction.RegisterDocument],
    mutationFn: (input: { body: RegisterDocumentRequest; fileName: string }) =>
      documentService.register(datasetId ?? '', input.body),
    onSuccess: (_document, { fileName }) => {
      message.success(`「${fileName}」已上传`);
      queryClient.invalidateQueries({ queryKey: [DocumentApiAction.FetchDocumentList, datasetId] });
    },
  });

  return { data, loading: isPending, registerDocument: mutateAsync };
}

export function useFetchDocumentPreview(documentId?: string) {
  const { data, isPending, isError } = useQuery({
    queryKey: [DocumentApiAction.PreviewDocument, documentId],
    enabled: !!documentId,
    queryFn: () => documentService.preview(documentId ?? '', { skipGlobalErrorToast: true }),
  });

  return { data, loading: isPending, isError };
}

export function useDownloadDocument() {
  const { data, isPending, mutateAsync } = useMutation({
    mutationKey: [DocumentApiAction.DownloadDocument],
    mutationFn: (documentId: string) => documentService.download(documentId),
  });

  return { data, loading: isPending, downloadDocument: mutateAsync };
}

export function useStopDocument() {
  const queryClient = useQueryClient();
  const { datasetId } = useGetDatasetParams();

  const { data, isPending, mutateAsync } = useMutation({
    mutationKey: [DocumentApiAction.StopDocument],
    mutationFn: (documentId: string) => documentService.stop(documentId),
    onSuccess: () => {
      message.success('正在停止解析');
      queryClient.invalidateQueries({ queryKey: [DocumentApiAction.FetchDocumentList, datasetId] });
    },
  });

  return { data, loading: isPending, stopDocument: mutateAsync };
}

export function useParseDocument() {
  const queryClient = useQueryClient();
  const { datasetId } = useGetDatasetParams();

  const { data, isPending, mutateAsync } = useMutation({
    mutationKey: [DocumentApiAction.ParseDocument],
    mutationFn: (documentId: string) => documentService.parse(documentId),
    onSuccess: () => {
      message.success('已重新解析');
      queryClient.invalidateQueries({ queryKey: [DocumentApiAction.FetchDocumentList, datasetId] });
    },
  });

  return { data, loading: isPending, parseDocument: mutateAsync };
}

export function useUpdateDocument() {
  const { replaceDocument } = useDocumentListCache();

  const { data, isPending, mutateAsync } = useMutation({
    mutationKey: [DocumentApiAction.UpdateDocument],
    mutationFn: (input: { documentId: string; body: UpdateDocumentRequest }) =>
      documentService.update(input.documentId, input.body),
    onSuccess: ({ data: document }) => {
      if (!document) return;
      message.success(document.enabled ? '文档已启用' : '文档已停用');
      replaceDocument(document);
    },
  });

  return { data, loading: isPending, updateDocument: mutateAsync };
}

export function useDeleteDocument() {
  const queryClient = useQueryClient();
  const { datasetId } = useGetDatasetParams();

  const { data, isPending, mutateAsync } = useMutation({
    mutationKey: [DocumentApiAction.DeleteDocument],
    mutationFn: (documentId: string) => documentService.delete(documentId),
    onSuccess: () => {
      message.success('文档已删除');
      queryClient.invalidateQueries({ queryKey: [DocumentApiAction.FetchDocumentList, datasetId] });
    },
  });

  return { data, loading: isPending, deleteDocument: mutateAsync };
}

function progressDelay(rows: DocumentProgress[] | undefined): number {
  return rows?.some((row) => row.status === 'cancelling') ? 400 : 1500;
}

function isTerminal(status: string) {
  return status === 'done' || status === 'failed' || status === 'cancelled';
}

/** 跟踪仍在解析的文档。有终态时刷新列表，否则把进度写回列表缓存。 */
export function useWatchDocumentProgress(documentIds: string[]) {
  const { datasetId } = useGetDatasetParams();
  const { patchProgress, reload } = useDocumentListCache();
  const idKey = [...documentIds].sort().join('\0');
  const ids = useMemo(() => (idKey ? idKey.split('\0') : []), [idKey]);
  const appliedAt = useRef(0);

  const { data, dataUpdatedAt } = useQuery({
    queryKey: [DocumentApiAction.FetchDocumentProgress, datasetId, ids],
    enabled: Boolean(datasetId) && ids.length > 0,
    staleTime: 0,
    retry: false,
    queryFn: async () => {
      try {
        return await documentService.batchStatus({ documentIds: ids }, { skipGlobalErrorToast: true });
      } catch {
        return null;
      }
    },
    refetchInterval: (query) => progressDelay(query.state.data?.data),
  });

  useEffect(() => {
    if (!dataUpdatedAt || dataUpdatedAt === appliedAt.current) return;
    appliedAt.current = dataUpdatedAt;
    const rows = data?.data;
    if (!rows) return;
    if (rows.some((row) => isTerminal(row.status))) {
      reload();
      return;
    }
    patchProgress(rows);
  }, [data, dataUpdatedAt, patchProgress, reload]);
}
