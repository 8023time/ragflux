/** 创建会话。 */
export interface CreateSessionRequest {
  datasetId: string;
  title?: string;
}

/** 修改会话标题。 */
export interface UpdateSessionRequest {
  title: string;
}

/** 按知识库筛选会话。 */
export interface ListSessionsRequest {
  datasetId?: string;
}

/** 会话视图。只包含侧边栏筛选、展示和跳转用到的字段。 */
export interface SessionView {
  id: string;
  datasetId: string;
  title: string;
  status: number;
}

/** 消息引用的分块信息。定位字段在分块重解析后仍保留，用于前端跳转到具体位置。 */
export interface CitationView {
  position: number;
  chunkId: string;
  score: number;
  documentId: string;
  documentName: string;
  pageNumber: number;
  elementType: string;
  chunkIndex: number;
}

/** 会话消息视图。时间不展示，因此不返回。 */
export interface MessageView {
  id: string;
  role: string;
  content: string;
  citations: CitationView[];
}

/** 问答请求。回答通过 SSE 推送，不走统一 JSON 包装。 */
export interface ChatCompletionRequest {
  sessionId: string;
  content: string;
}

/** 问答 SSE 事件。 */
export type ChatStreamEvent =
  | { type: 'delta'; content: string }
  | { type: 'done'; messageId: string; citations: CitationView[] }
  | { type: 'error'; message: string };
