/** 申请原文件的预签名上传地址。文件类型不参与签名，因此不上传。 */
export interface CreateUploadUrlRequest {
  fileName: string;
  sizeBytes: number;
}

/** 预签名上传地址。调用方只用对象键、地址和方法。 */
export interface UploadUrlResponse {
  r2Key: string;
  uploadUrl: string;
  method: 'PUT';
}

/** 前端直传完成后登记文档，此时尚未解析。哈希没有读取方，因此不上传。 */
export interface RegisterDocumentRequest {
  name: string;
  r2Key: string;
  sizeBytes: number;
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
