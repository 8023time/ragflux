import { fetchEventSource } from '@microsoft/fetch-event-source';
import type {
  ChatCompletionRequest,
  ChatStreamEvent,
  CreateSessionRequest,
  ListSessionsRequest,
  MessageView,
  SessionView,
  UpdateSessionRequest,
} from '@ragflux/shared/session';
import type { ApiResponse } from '@ragflux/shared/common';
import { apiPaths } from '@/api/api-paths';
import { refreshAccessToken } from '@/utils/refresh-token';
import { useUserInfoStore } from '@/stores/user-info-store';
import request from '@/utils/request';

const chatService = {
  /**
   * 列出当前用户在指定知识库下的会话
   * @param {ListSessionsRequest} params 可选的知识库编号
   * @returns {ApiResponse<SessionView[]>} 会话列表
   */
  list: (params: ListSessionsRequest): Promise<ApiResponse<SessionView[]>> =>
    request.get<SessionView[], ApiResponse<SessionView[]>>(apiPaths.sessions.list, { params }),

  /**
   * 创建会话
   * @param {CreateSessionRequest} body 知识库编号与可选标题
   * @returns {ApiResponse<SessionView>} 新建的会话
   */
  create: (body: CreateSessionRequest): Promise<ApiResponse<SessionView>> =>
    request.post<SessionView, ApiResponse<SessionView>>(apiPaths.sessions.create, body),

  /**
   * 修改会话标题
   * @param {string} sessionId 会话编号
   * @param {UpdateSessionRequest} body 新标题
   * @returns {ApiResponse<SessionView>} 更新后的会话
   */
  rename: (sessionId: string, body: UpdateSessionRequest): Promise<ApiResponse<SessionView>> =>
    request.patch<SessionView, ApiResponse<SessionView>>(apiPaths.sessions.rename(sessionId), body),

  /**
   * 删除会话
   * @param {string} sessionId 会话编号
   * @returns {ApiResponse<null>} null
   */
  delete: (sessionId: string): Promise<ApiResponse<null>> =>
    request.delete<null, ApiResponse<null>>(apiPaths.sessions.delete(sessionId)),

  /**
   * 列出会话中的消息
   * @param {string} sessionId 会话编号
   * @returns {ApiResponse<MessageView[]>} 消息列表与引用分块
   */
  messages: (sessionId: string): Promise<ApiResponse<MessageView[]>> =>
    request.get<MessageView[], ApiResponse<MessageView[]>>(apiPaths.sessions.messages(sessionId)),

  /**
   * 以 SSE 发起问答
   * - 回答不走统一 JSON 包装
   * - 遇到 401 时刷新访问令牌并重试一次
   * - 失败时抛出错误
   * @param {ChatCompletionRequest} body 会话编号与提问内容
   * @param {{ signal: AbortSignal; onEvent: (event: ChatStreamEvent) => void }} handlers 取消信号与事件回调
   * @returns {void} 无返回值
   */
  stream: async (
    body: ChatCompletionRequest,
    handlers: {
      signal: AbortSignal;
      onEvent: (event: ChatStreamEvent) => void;
    },
  ): Promise<void> => {
    await fetchEventSource(apiPaths.chat.completions, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'text/event-stream',
      },
      body: JSON.stringify(body),
      signal: handlers.signal,
      credentials: 'include',
      openWhenHidden: true,
      fetch: async (input, init) => {
        const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
        const send = (token: string | null) => {
          const headers = new Headers(init?.headers);
          if (token) headers.set('Authorization', `Bearer ${token}`);
          return fetch(url, { ...init, headers, credentials: 'include' });
        };
        const first = await send(useUserInfoStore.getState().accessToken);
        const state = useUserInfoStore.getState();
        const isLogin = Boolean(state.user && state.accessToken);
        if (first.status !== 401 || !isLogin) return first;
        try {
          const accessToken = await refreshAccessToken();
          const current = useUserInfoStore.getState();
          const loggedIn = Boolean(current.user && current.accessToken);
          if (!loggedIn) throw new Error('请先登录');
          current.setAccessToken(accessToken);
          return send(accessToken);
        } catch {
          const { clearUserInfo } = useUserInfoStore.getState();
          clearUserInfo();
          return first;
        }
      },
      async onopen(res) {
        if (res.status === 401) {
          const { clearUserInfo } = useUserInfoStore.getState();
          clearUserInfo();
          throw new Error('请先登录');
        }
        const contentType = res.headers.get('content-type') ?? '';
        if (!res.ok || !contentType.includes('text/event-stream')) {
          const text = await res.text();
          let message = '回答失败';
          try {
            const payload = JSON.parse(text) as ApiResponse<null>;
            if (payload.msg) message = payload.msg;
          } catch {
            message = '回答失败';
          }
          throw new Error(message);
        }
      },
      onmessage(message) {
        if (!message.data) return;
        try {
          handlers.onEvent(JSON.parse(message.data) as ChatStreamEvent);
        } catch {
          // 忽略无法解析的事件（如 keep-alive 或异常数据），避免中断整段流。
        }
      },
      onerror(error) {
        throw error;
      },
    });
  },
};

export default chatService;
