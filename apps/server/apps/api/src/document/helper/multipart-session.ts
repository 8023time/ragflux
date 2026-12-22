/** 未完成分片任务。uploadId 绑定当前用户，避免拿别人的任务续传。 */
export type MultipartSession = {
  userId: string;
  datasetId: string;
  r2Key: string;
  uploadId: string;
  fileHash: string;
  fileName: string;
  sizeBytes: number;
  partSize: number;
  partCount: number;
};

/** 分片任务 Redis 键。
 * @param userId 当前用户编号
 * @param uploadId 分片任务编号
 * @returns Redis 键
 */
export function multipartSessionKey(userId: string, uploadId: string): string {
  return `document:multipart:${userId}:${uploadId}`;
}

/** 同一用户、知识库和文件哈希对应的未完成任务。用于断点续传。
 * @param userId 当前用户编号
 * @param datasetId 知识库编号
 * @param fileHash 文件哈希
 * @returns Redis 键
 */
export function multipartResumeKey(userId: string, datasetId: string, fileHash: string): string {
  return `document:multipart:resume:${userId}:${datasetId}:${fileHash}`;
}
