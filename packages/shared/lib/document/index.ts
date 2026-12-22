/** 申请原文件的预签名上传地址。文件类型不参与签名，因此不上传。 */
export interface CreateUploadUrlRequest {
  fileName: string;
  sizeBytes: number;
}

/** 预签名上传地址。调用方只用对象键、地址和方法。 */
export interface UploadUrlResponse {
  r2Key: string;
  uploadUrl: string;
  method: "PUT";
}

/** 上传前检查秒传与未完成分片。哈希按知识库和当前用户隔离，不能跨库复用。 */
export interface CheckUploadRequest {
  datasetId: string;
  fileName: string;
  sizeBytes: number;
  fileHash: string;
}

/** 已上传分片。partNumber 从 1 开始，etag 来自对象存储响应头。 */
export interface UploadedPartView {
  partNumber: number;
  etag: string;
  sizeBytes: number;
}

/**
 * 上传检查结果。
 * instant 表示同一知识库已有相同内容，可直接登记；
 * put 表示整包预签名直传；
 * multipart 表示分片直传，resume 为 true 时带上已上传分片。
 */
export interface CheckUploadResult {
  mode: "instant" | "put" | "multipart";
  r2Key: string;
  uploadUrl?: string;
  method?: "PUT";
  uploadId?: string;
  partSize?: number;
  partCount?: number;
  uploadedParts?: UploadedPartView[];
  resume?: boolean;
}

/** 初始化分片上传。同一用户同一知识库同一哈希会复用未完成任务。 */
export interface InitMultipartRequest {
  datasetId: string;
  fileName: string;
  sizeBytes: number;
  fileHash: string;
}

/** 分片上传任务。partSize 除最后一片外不小于 5 MiB。 */
export interface InitMultipartResult {
  r2Key: string;
  uploadId: string;
  partSize: number;
  partCount: number;
  uploadedParts: UploadedPartView[];
}

/** 为尚未上传的分片签发预签名地址。 */
export interface SignMultipartPartsRequest {
  uploadId: string;
  partNumbers: number[];
}

/** 单个分片的预签名 PUT 地址。 */
export interface SignedPartUrl {
  partNumber: number;
  uploadUrl: string;
  method: "PUT";
}

/** 分片预签名地址列表。 */
export interface SignMultipartPartsResult {
  parts: SignedPartUrl[];
}

/** 查询对象存储上已经收到的分片，供断点续传跳过。 */
export interface ListMultipartPartsRequest {
  uploadId: string;
}

/** 已上传分片列表。 */
export interface ListMultipartPartsResult {
  uploadId: string;
  r2Key: string;
  parts: UploadedPartView[];
}

/** 合并分片。parts 必须覆盖 1..partCount，etag 与对象存储一致。 */
export interface CompleteMultipartRequest {
  uploadId: string;
  parts: Array<{
    partNumber: number;
    etag: string;
  }>;
}

/** 合并完成后的对象键，随后走登记接口。 */
export interface CompleteMultipartResult {
  r2Key: string;
}

/** 取消未完成的分片上传并清理对象存储任务。 */
export interface AbortMultipartRequest {
  uploadId: string;
}

/** 前端直传完成后登记文档，此时尚未解析。fileHash 用于同一知识库内的秒传。 */
export interface RegisterDocumentRequest {
  name: string;
  r2Key: string;
  sizeBytes: number;
  fileHash: string;
}

/** 修改文档启用状态。 */
export interface UpdateDocumentRequest {
  enabled: boolean;
}

/** 批量查询文档解析进度。 */
export interface BatchDocumentStatusRequest {
  documentIds: string[];
}

/** 文档视图。只包含列表、详情和启停用到的字段。 */
export interface DocumentView {
  id: string;
  datasetId: string;
  name: string;
  sizeBytes: number;
  status: string;
  progress: number;
  enabled: boolean;
  lastError: string | null;
  updatedAt: string;
  chunkCount: number;
}

/** 文档解析进度。版本号只在服务端比对任务，不返回。 */
export interface DocumentProgress {
  id: string;
  status: string;
  progress: number;
  lastError: string | null;
}

/** 文档预览或下载链接。 */
export interface DocumentLink {
  url: string;
}
