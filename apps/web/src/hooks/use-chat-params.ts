import { useCallback, useRef } from 'react';
import { useSearchParams } from 'react-router';
import { ChatSearchParams } from '@/constants/chat';

/** 读取聊天页查询参数：知识库编号和名称、会话、是否为刚创建的会话。 */
export function useGetChatSearchParams() {
  const [currentQueryParameters] = useSearchParams();

  return {
    datasetId: currentQueryParameters.get(ChatSearchParams.DatasetId) || undefined,
    datasetName: currentQueryParameters.get(ChatSearchParams.DatasetName) || undefined,
    sessionId: currentQueryParameters.get(ChatSearchParams.SessionId) || undefined,
    isNew: currentQueryParameters.get(ChatSearchParams.IsNew) === 'true',
  };
}

/** 分别设置聊天页的知识库、会话、是否为刚创建的会话。 */
export function useChatUrlParams() {
  const [currentQueryParameters, setSearchParams] = useSearchParams();
  const currentRef = useRef(currentQueryParameters);
  const pendingRef = useRef<URLSearchParams | null>(null);
  currentRef.current = currentQueryParameters;

  const write = useCallback(
    (apply: (params: URLSearchParams) => void, replace = false) => {
      const next = new URLSearchParams(pendingRef.current ?? currentRef.current);
      apply(next);
      pendingRef.current = next;
      setSearchParams(next, { replace });
      queueMicrotask(() => {
        if (pendingRef.current === next) pendingRef.current = null;
      });
    },
    [setSearchParams],
  );

  const setDatasetId = useCallback(
    (datasetId?: string, replace = false) => {
      write((params) => {
        const previous = params.get(ChatSearchParams.DatasetId);
        if (!datasetId) {
          params.delete(ChatSearchParams.DatasetId);
          params.delete(ChatSearchParams.DatasetName);
          return;
        }
        params.set(ChatSearchParams.DatasetId, datasetId);
        if (previous !== datasetId) params.delete(ChatSearchParams.DatasetName);
      }, replace);
    },
    [write],
  );

  const setDataset = useCallback(
    (datasetId: string, datasetName: string, replace = false) => {
      write((params) => {
        params.set(ChatSearchParams.DatasetId, datasetId);
        params.set(ChatSearchParams.DatasetName, datasetName);
      }, replace);
    },
    [write],
  );

  const setSessionId = useCallback(
    (sessionId?: string, replace = false) => {
      write((params) => {
        if (!sessionId) params.delete(ChatSearchParams.SessionId);
        else params.set(ChatSearchParams.SessionId, sessionId);
      }, replace);
    },
    [write],
  );

  const setIsNew = useCallback(
    (isNew: boolean, replace = false) => {
      write((params) => {
        if (isNew) params.set(ChatSearchParams.IsNew, 'true');
        else params.delete(ChatSearchParams.IsNew);
      }, replace);
    },
    [write],
  );

  return { setDatasetId, setDataset, setSessionId, setIsNew };
}
