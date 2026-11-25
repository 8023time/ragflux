import type { CitationView, MessageView } from '@ragflux/shared/session';
import { useEffect, useMemo, useReducer, useRef } from 'react';
import message from '@/components/ui/message';
import { MessageType } from '@/constants/chat';
import { useCreateSession, useFetchSessionMessages, useReloadSessionList } from '@/hooks/use-chat-request';
import { useChatUrlParams, useGetChatSearchParams } from '@/hooks/use-chat-params';
import { useChatSession } from '@/pages/chat/contexts/ChatSessionContext';
import { useChatStream } from '@/pages/chat/hooks/use-chat-stream';
import { showRequestError } from '@/utils/request';

interface PanelMessage {
  id: string;
  role: string;
  content: string;
  citations?: CitationView[];
}

function toPanel(item: MessageView): PanelMessage {
  return {
    id: String(item.id),
    role: item.role,
    content: item.content,
    citations: item.citations,
  };
}

/**
 * 本会话的乐观消息。messages 是已经完成的乐观消息（用户提问 + 已结束的助手回答），
 * streaming 是正在生成的那一条助手消息。二者都属于同一个 sessionId，切走即清空。
 */
interface ChatMessagesState {
  sessionId: string | undefined;
  messages: PanelMessage[];
  streaming: PanelMessage | null;
}

type ChatMessagesAction =
  | { type: 'reset'; sessionId: string | undefined }
  | { type: 'start-stream'; sessionId: string; user: PanelMessage; assistant: PanelMessage }
  | { type: 'delta'; assistantId: string; content: string }
  | { type: 'commit'; assistantId: string; messageId: string; citations: CitationView[] }
  | { type: 'error'; assistantId: string; message: string }
  | { type: 'finish-stream'; assistantId: string };

/**
 * 消息状态的唯一转换点。每次事件都按 assistantId 校验，避免「切走后又切回」或
 * 并发流串台时，旧流的事件误写进新流。
 */
function chatMessagesReducer(state: ChatMessagesState, action: ChatMessagesAction): ChatMessagesState {
  switch (action.type) {
    case 'reset':
      return { sessionId: action.sessionId, messages: [], streaming: null };

    case 'start-stream':
      return {
        sessionId: action.sessionId,
        messages: [...state.messages, action.user],
        streaming: action.assistant,
      };

    case 'delta': {
      if (state.streaming?.id !== action.assistantId) return state;
      return { ...state, streaming: { ...state.streaming, content: state.streaming.content + action.content } };
    }

    case 'commit': {
      if (state.streaming?.id !== action.assistantId) return state;
      return {
        ...state,
        messages: [...state.messages, { ...state.streaming, id: action.messageId, citations: action.citations }],
        streaming: null,
      };
    }

    case 'error': {
      if (state.streaming?.id !== action.assistantId) return state;
      const content = state.streaming.content;
      return {
        ...state,
        streaming: {
          ...state.streaming,
          content: content ? `${content}\n\n⚠ ${action.message}` : `⚠ ${action.message}`,
        },
      };
    }

    case 'finish-stream': {
      if (state.streaming?.id !== action.assistantId) return state;
      return { ...state, messages: [...state.messages, state.streaming], streaming: null };
    }
  }
}

/** ChatBody 的数据与流式拼装逻辑，抽出来让 ChatBody 只做渲染。 */
export function useChatBody() {
  const { datasetId, sessionId, isNew } = useGetChatSearchParams();
  const { setSessionId, setIsNew } = useChatUrlParams();
  const { hasEmptySession, setSessionName, removeNewSession } = useChatSession();
  const reloadSessions = useReloadSessionList();
  const { createSession } = useCreateSession();
  const { data: messagesResult } = useFetchSessionMessages();
  const { streaming, send: streamSend, stop } = useChatStream();

  const [state, dispatch] = useReducer(chatMessagesReducer, sessionId, (id) => ({
    sessionId: id,
    messages: [],
    streaming: null,
  }));
  const streamingSessionRef = useRef<string | null>(null);

  // 会话切换（含新建后临时编号换成正式编号）时，清掉属于上一个会话的乐观消息。
  if (sessionId !== state.sessionId) {
    dispatch({ type: 'reset', sessionId });
  }

  // 切到别的会话时中止当前流。
  useEffect(() => {
    if (streamingSessionRef.current && streamingSessionRef.current !== sessionId) {
      streamingSessionRef.current = null;
      stop();
    }
  }, [sessionId, stop]);

  // 屏幕上显示 = 服务端已落库的历史 + 本会话的乐观/流式消息。
  const messages = useMemo(() => {
    const persisted = (messagesResult?.data ?? []).map(toPanel);
    return [...persisted, ...state.messages, ...(state.streaming ? [state.streaming] : [])];
  }, [messagesResult, state.messages, state.streaming]);

  const canSend = Boolean(datasetId) && !streaming;
  const started = messages.length > 0;
  const streamingId = streaming ? state.streaming?.id : undefined;

  /** 确保当前会话存在：已有会话原样返回，否则新建并把临时编号换成正式编号。 */
  async function ensureSession(datasetIdValue: string, text: string): Promise<string | null> {
    if (sessionId && !isNew) return sessionId;

    const created = await createSession({ datasetId: datasetIdValue, title: text.slice(0, 40) });
    if (!created.data) return null;

    const draftId = isNew ? sessionId : undefined;
    if (draftId) removeNewSession(draftId);
    setSessionName(created.data.title || '新会话');
    setSessionId(created.data.id, true);
    setIsNew(false, true);
    return created.data.id;
  }

  function send(content: string): boolean {
    const text = content.trim();
    if (!text || streaming || !datasetId) return false;
    if (!sessionId && hasEmptySession) {
      message.error('请先完成当前空会话，再新建会话');
      return false;
    }

    (async () => {
      try {
        const currentId = await ensureSession(datasetId, text);
        if (!currentId) return;
        streamingSessionRef.current = currentId;

        const assistantId = `a-${Date.now()}`;
        dispatch({
          type: 'start-stream',
          sessionId: currentId,
          user: { id: `u-${Date.now()}`, role: MessageType.User, content: text },
          assistant: { id: assistantId, role: MessageType.Assistant, content: '' },
        });

        await streamSend({ sessionId: currentId, content: text }, (event) => {
          if (event.type === 'delta') dispatch({ type: 'delta', assistantId, content: event.content });
          if (event.type === 'done') {
            dispatch({ type: 'commit', assistantId, messageId: String(event.messageId), citations: event.citations });
          }
          if (event.type === 'error') dispatch({ type: 'error', assistantId, message: event.message });
        });
        dispatch({ type: 'finish-stream', assistantId });
      } catch (error) {
        // 流式错误已在 use-chat-stream 里提示；这里兜底建会话失败的情况。
        showRequestError(error, '回答失败');
      } finally {
        streamingSessionRef.current = null;
        reloadSessions();
      }
    })();

    return true;
  }

  return {
    messages,
    streaming,
    canSend,
    started,
    streamingId,
    send,
    stop,
  };
}
