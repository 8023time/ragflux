/** 停止解析时写入的 Redis 键。文档流水线在每个步骤开始前读取，读到就改为 cancelled。
 * @param documentId 文档编号
 * @returns 取消标记的键
 */
export function documentCancelKey(documentId: string): string {
  return `document:cancel:${documentId}`;
}

/** 取消标记的过期时间，单位秒。 */
export const DOCUMENT_CANCEL_TTL_SECONDS = 24 * 60 * 60;
