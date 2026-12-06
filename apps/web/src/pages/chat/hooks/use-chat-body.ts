import type { CitationView, MessageView } from '@ragflux/shared/session';
import { useEffect, useMemo, useReducer, useRef } from 'react';
import message from '@/components/ui/message';
import { MessageType } from '@/constants/chat';
import { useCreateSession, useFetchSessionMessages, useReloadSessionList } from '@/hooks/use-chat-request';
import { useChatUrlParams, useGetChatSearchParams } from '@/hooks/use-chat-params';
import { useChatSession } from '../contexts/chat-session-context';
import { useChatStream } from '../hooks/use-chat-stream';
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

/** 服务端已经带回的消息不要再拼一次本地副本，避免新会话第一条提问显示两遍。 */
function mergeMessages(persisted: PanelMessage[], pending: PanelMessage[]) {
  const limit = Math.min(persisted.length, pending.length);
  for (let size = limit; size > 0; size -= 1) {
    const persistedTail = persisted.slice(-size);
    const pendingHead = pending.slice(0, size);
    const duplicated = persistedTail.every(
      (item, index) => item.role === pendingHead[index]?.role && item.content === pendingHead[index]?.content,
    );
    if (duplicated) return [...persisted, ...pending.slice(size)];
  }
  return [...persisted, ...pending];
}

/**
 * 本会话的乐观消息。messages 是已经完成的乐观消息（用户提问 + 已结束的助手回答），
 * streaming 是正在生成的那一条助手消息。二者都属于同一个 sessionId，切走即清空。
 */
interface ChatMessagesState {
  sessionId: string | undefined;
  urlSessionId: string | undefined;
  /** 这次发送正在替换的临时编号。地址栏还停在它上面时，不要清掉已经发出的消息。 */
  draftId: string | undefined;
  messages: PanelMessage[];
  streaming: PanelMessage | null;
}

type ChatMessagesAction =
  | { type: 'sync-url'; sessionId: string | undefined }
  | { type: 'start-stream'; sessionId: string; draftId?: string; user: PanelMessage; assistant: PanelMessage }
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
    case 'sync-url': {
      const next = action.sessionId;
      if (next === state.sessionId) return { ...state, urlSessionId: next, draftId: undefined };
      if (state.draftId && next === state.draftId) return state;
      if (next === state.urlSessionId) return state;
      return { sessionId: next, urlSessionId: next, draftId: undefined, messages: [], streaming: null };
    }

    case 'start-stream': {
      const sameConversation =
        state.sessionId === action.sessionId || (action.draftId !== undefined && state.sessionId === action.draftId);
      return {
        sessionId: action.sessionId,
        urlSessionId: state.urlSessionId,
        draftId: action.draftId,
        messages: [...(sameConversation ? state.messages : []), action.user],
        streaming: action.assistant,
      };
    }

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
  const { setSession } = useChatUrlParams();
  const { hasEmptySession, setSessionName, replaceNewSession, newSessions } = useChatSession();
  const reloadSessions = useReloadSessionList();
  const { createSession } = useCreateSession();
  const { data: messagesResult, loading: messagesLoading } = useFetchSessionMessages();
  const { streaming, send: streamSend, stop } = useChatStream();

  const [state, dispatch] = useReducer(chatMessagesReducer, sessionId, (id) => ({
    sessionId: id,
    urlSessionId: id,
    draftId: undefined,
    messages: [],
    streaming: null,
  }));
  const streamingSessionRef = useRef<string | null>(null);
  const draftIdRef = useRef<string | undefined>(undefined);

  // 地址栏追上这次发送使用的正式编号时，只对齐编号，不清空已经发出的消息。
  if (sessionId !== state.urlSessionId) {
    dispatch({ type: 'sync-url', sessionId });
  }

  // 切到别的会话时中止当前流。临时编号换成正式编号不算切走。
  useEffect(() => {
    const active = streamingSessionRef.current;
    if (!active) return;
    if (sessionId === active || sessionId === draftIdRef.current) return;
    streamingSessionRef.current = null;
    draftIdRef.current = undefined;
    stop();
  }, [sessionId, stop]);

  // 屏幕上显示 = 服务端已落库的历史 + 本会话的乐观/流式消息。
  const messages = useMemo(() => {
    const sameSession = Boolean(sessionId) && !isNew && sessionId === state.sessionId;
    const persisted = sameSession ? (messagesResult?.data ?? []).map(toPanel) : [];
    const pending = [...state.messages, ...(state.streaming ? [state.streaming] : [])];
    return mergeMessages(persisted, pending);
  }, [isNew, messagesResult, sessionId, state.messages, state.sessionId, state.streaming]);

  const canSend = Boolean(datasetId) && !streaming;
  const started = messages.length > 0;
  const historyLoading =
    Boolean(sessionId) && !isNew && messagesLoading && messagesResult === undefined && state.messages.length === 0;
  const streamingId = streaming ? state.streaming?.id : undefined;

  /** 临时编号只用于展示。发送时创建后端会话，返回正式编号，由发送流程再替换地址栏。 */
  async function ensureSession(datasetIdValue: string, text: string) {
    if (sessionId && !isNew) return { id: sessionId, draftId: undefined, title: undefined };

    const draft = isNew ? newSessions.find((item) => item.id === sessionId) : undefined;
    const title = draft?.title.trim() || text.slice(0, 40);
    const created = await createSession({ datasetId: datasetIdValue, title });
    if (!created.data) return null;

    return {
      id: created.data.id,
      draftId: isNew ? sessionId : undefined,
      title: created.data.title || title || '新会话',
    };
  }

  function send(content: string): boolean {
    const text = content.trim();
    if (!text || streaming || !datasetId) return false;
    if (!sessionId && hasEmptySession) {
      message.error('请先完成当前空会话，再新建会话');
      return false;
    }

    (async () => {
      let currentId: string | undefined;
      try {
        const ready = await ensureSession(datasetId, text);
        if (!ready) return;
        currentId = ready.id;
        draftIdRef.current = ready.draftId;
        streamingSessionRef.current = currentId;

        const assistantId = `a-${Date.now()}`;
        dispatch({
          type: 'start-stream',
          sessionId: currentId,
          draftId: ready.draftId,
          user: { id: `u-${Date.now()}`, role: MessageType.User, content: text },
          assistant: { id: assistantId, role: MessageType.Assistant, content: '' },
        });
        if (ready.draftId) {
          replaceNewSession(ready.draftId, {
            id: currentId,
            datasetId,
            title: ready.title || '新会话',
            status: 1,
          });
        }
        if (ready.title) setSessionName(ready.title);
        if (ready.draftId || isNew || !sessionId) setSession(currentId, false, true);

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
        if (currentId && streamingSessionRef.current === currentId) {
          streamingSessionRef.current = null;
          draftIdRef.current = undefined;
        }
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
    historyLoading,
    streamingId,
    listKey: state.sessionId ?? '',
    send,
    stop,
  };
}
