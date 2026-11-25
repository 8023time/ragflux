import type { ChatCompletionRequest, ChatStreamEvent } from '@ragflux/shared/session';
import { useCallback, useRef, useState } from 'react';
import chatService from '@/services/chat-service';
import { showRequestError } from '@/utils/request';

/**
 * 承载一次 SSE 问答的流式生命周期。
 * 流式不是「一次请求一个返回值」，所以不套 useMutation，这里直接驱动 chatService.stream：
 * 维护进行中标志与取消控制器，并区分 AbortError 与真正的错误。
 */
export function useChatStream() {
  const [streaming, setStreaming] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const send = useCallback(async (body: ChatCompletionRequest, onEvent: (event: ChatStreamEvent) => void) => {
    const controller = new AbortController();
    abortRef.current = controller;
    setStreaming(true);
    try {
      await chatService.stream(body, { signal: controller.signal, onEvent });
    } catch (error) {
      if (!(error instanceof DOMException && error.name === 'AbortError')) {
        showRequestError(error, '回答失败');
      }
    } finally {
      setStreaming(false);
      abortRef.current = null;
    }
  }, []);

  const stop = useCallback(() => {
    abortRef.current?.abort();
  }, []);

  return { streaming, send, stop };
}
