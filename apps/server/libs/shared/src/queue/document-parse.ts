import { isBusinessId } from '../common/id.js';

/** Outbox topic 与主队列同名。消息里只有文档编号和解析版本，正文在 PostgreSQL。 */
export const DOCUMENT_PARSE_TOPIC = 'document.parse';

/**
 * 解析锁被占用或处理抛错时，消息在这里停留后再回到主队列。
 * 队列参数在首次声明后不能改；调整延时需要换队列名或删掉旧队列。
 */
export const DOCUMENT_PARSE_RETRY_TOPIC = 'document.parse.retry';

export const DOCUMENT_PARSE_RETRY_DELAY_MS = 15_000;

export type DocumentParseMessage = {
  documentId: string;
  parseVersion: number;
};

/** 另一个 Worker 正在处理同一文档。队列延后重试，不把文档记成失败。 */
export class DocumentParseBusyError extends Error {
  constructor() {
    super('文档正在解析');
    this.name = 'DocumentParseBusyError';
  }
}

export function isDocumentParseBusy(error: unknown): boolean {
  return error instanceof DocumentParseBusyError || (error instanceof Error && error.name === 'DocumentParseBusyError');
}

export function readDocumentParseMessage(payload: unknown): DocumentParseMessage | null {
  if (!payload || typeof payload !== 'object') {
    return null;
  }
  const record = payload as Record<string, unknown>;
  const documentId = record.documentId;
  const parseVersion = Number(record.parseVersion);
  if (!isBusinessId(documentId) || !Number.isInteger(parseVersion) || parseVersion <= 0) {
    return null;
  }
  return { documentId, parseVersion };
}
