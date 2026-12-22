import type {
  AbortMultipartRequest,
  BatchDocumentStatusRequest,
  CheckUploadRequest,
  CheckUploadResult,
  CompleteMultipartRequest,
  CompleteMultipartResult,
  CreateUploadUrlRequest,
  DocumentLink,
  DocumentProgress,
  DocumentView,
  InitMultipartRequest,
  InitMultipartResult,
  ListMultipartPartsRequest,
  ListMultipartPartsResult,
  RegisterDocumentRequest,
  SignMultipartPartsRequest,
  SignMultipartPartsResult,
  UpdateDocumentRequest,
  UploadUrlResponse,
} from '@ragflux/shared/document';
import type { ApiResponse } from '@ragflux/shared/common';
import { apiPaths } from '@/api/api-paths';
import request from '@/utils/request';
import { putWithProgress } from '@/utils/upload-engine';

const documentService = {
  /**
   * 申请原文件的预签名上传地址
   * @param {CreateUploadUrlRequest} body 文件名与大小
   * @returns {ApiResponse<UploadUrlResponse>} 预签名地址
   */
  createUploadUrl: (body: CreateUploadUrlRequest): Promise<ApiResponse<UploadUrlResponse>> =>
    request.post<UploadUrlResponse, ApiResponse<UploadUrlResponse>>(apiPaths.document.createUploadUrl, body),

  /**
   * 检查秒传、整包直传或分片续传
   * @param {CheckUploadRequest} body 知识库、文件名、大小与哈希
   * @returns {ApiResponse<CheckUploadResult>} 上传方式
   */
  checkUpload: (body: CheckUploadRequest): Promise<ApiResponse<CheckUploadResult>> =>
    request.post<CheckUploadResult, ApiResponse<CheckUploadResult>>(apiPaths.document.checkUpload, body, {
      skipGlobalErrorToast: true,
    }),

  /**
   * 初始化或复用分片上传任务
   * @param {InitMultipartRequest} body 知识库、文件名、大小与哈希
   * @returns {ApiResponse<InitMultipartResult>} 分片任务
   */
  initMultipart: (body: InitMultipartRequest): Promise<ApiResponse<InitMultipartResult>> =>
    request.post<InitMultipartResult, ApiResponse<InitMultipartResult>>(apiPaths.document.initMultipart, body, {
      skipGlobalErrorToast: true,
    }),

  /**
   * 签发分片预签名地址
   * @param {SignMultipartPartsRequest} body 任务编号与分片序号
   * @returns {ApiResponse<SignMultipartPartsResult>} 分片地址
   */
  signMultipartParts: (body: SignMultipartPartsRequest): Promise<ApiResponse<SignMultipartPartsResult>> =>
    request.post<SignMultipartPartsResult, ApiResponse<SignMultipartPartsResult>>(
      apiPaths.document.signMultipartParts,
      body,
      { skipGlobalErrorToast: true },
    ),

  /**
   * 查询已上传分片
   * @param {ListMultipartPartsRequest} body 任务编号
   * @returns {ApiResponse<ListMultipartPartsResult>} 已上传分片
   */
  listMultipartParts: (body: ListMultipartPartsRequest): Promise<ApiResponse<ListMultipartPartsResult>> =>
    request.post<ListMultipartPartsResult, ApiResponse<ListMultipartPartsResult>>(
      apiPaths.document.listMultipartParts,
      body,
      { skipGlobalErrorToast: true },
    ),

  /**
   * 合并分片
   * @param {CompleteMultipartRequest} body 任务编号与 etag
   * @returns {ApiResponse<CompleteMultipartResult>} 对象键
   */
  completeMultipart: (body: CompleteMultipartRequest): Promise<ApiResponse<CompleteMultipartResult>> =>
    request.post<CompleteMultipartResult, ApiResponse<CompleteMultipartResult>>(
      apiPaths.document.completeMultipart,
      body,
      { skipGlobalErrorToast: true },
    ),

  /**
   * 取消分片上传
   * @param {AbortMultipartRequest} body 任务编号
   * @returns {ApiResponse<null>} null
   */
  abortMultipart: (body: AbortMultipartRequest): Promise<ApiResponse<null>> =>
    request.post<null, ApiResponse<null>>(apiPaths.document.abortMultipart, body, { skipGlobalErrorToast: true }),

  /**
   * 列出知识库下的文档
   * @param {string} datasetId 知识库编号
   * @returns {ApiResponse<DocumentView[]>} 文档列表
   */
  list: (datasetId: string): Promise<ApiResponse<DocumentView[]>> =>
    request.get<DocumentView[], ApiResponse<DocumentView[]>>(apiPaths.document.list(datasetId)),

  /**
   * 在直传完成后登记文档
   * - 此时尚未解析
   * @param {string} datasetId 知识库编号
   * @param {RegisterDocumentRequest} body 文件名、对象键、大小与哈希
   * @returns {ApiResponse<DocumentView>} 登记后的文档
   */
  register: (datasetId: string, body: RegisterDocumentRequest): Promise<ApiResponse<DocumentView>> =>
    request.post<DocumentView, ApiResponse<DocumentView>>(apiPaths.document.register(datasetId), body),

  /**
   * 获取文档详情
   * @param {string} documentId 文档编号
   * @returns {ApiResponse<DocumentView>} 文档视图
   */
  get: (documentId: string): Promise<ApiResponse<DocumentView>> =>
    request.get<DocumentView, ApiResponse<DocumentView>>(apiPaths.document.detail(documentId)),

  /**
   * 修改文档启用状态
   * @param {string} documentId 文档编号
   * @param {UpdateDocumentRequest} body 是否启用
   * @returns {ApiResponse<DocumentView>} 更新后的文档
   */
  update: (documentId: string, body: UpdateDocumentRequest): Promise<ApiResponse<DocumentView>> =>
    request.put<DocumentView, ApiResponse<DocumentView>>(apiPaths.document.update(documentId), body),

  /**
   * 删除文档及其存储对象
   * @param {string} documentId 文档编号
   * @returns {ApiResponse<null>} null
   */
  delete: (documentId: string): Promise<ApiResponse<null>> =>
    request.delete<null, ApiResponse<null>>(apiPaths.document.delete(documentId)),

  /**
   * 批量查询文档解析进度
   * - 传入 skipGlobalErrorToast 时不弹出全局错误提示
   * @param {BatchDocumentStatusRequest} body 文档编号列表
   * @param {{ skipGlobalErrorToast?: boolean }} [config] 请求配置
   * @returns {ApiResponse<DocumentProgress[]>} 各文档的解析进度
   */
  batchStatus: (
    body: BatchDocumentStatusRequest,
    config?: { skipGlobalErrorToast?: boolean },
  ): Promise<ApiResponse<DocumentProgress[]>> =>
    request.post<DocumentProgress[], ApiResponse<DocumentProgress[]>>(apiPaths.document.batchStatus, body, config),

  /**
   * 获取文档预览链接
   * @param {string} documentId 文档编号
   * @param {{ skipGlobalErrorToast?: boolean }} [config] 传入时由调用方自己提示错误
   * @returns {ApiResponse<DocumentLink>} 限时预览地址
   */
  preview: (documentId: string, config?: { skipGlobalErrorToast?: boolean }): Promise<ApiResponse<DocumentLink>> =>
    request.get<DocumentLink, ApiResponse<DocumentLink>>(apiPaths.document.preview(documentId), config),

  /**
   * 获取文档下载链接
   * @param {string} documentId 文档编号
   * @returns {ApiResponse<DocumentLink>} 限时下载地址
   */
  download: (documentId: string): Promise<ApiResponse<DocumentLink>> =>
    request.get<DocumentLink, ApiResponse<DocumentLink>>(apiPaths.document.download(documentId)),

  /**
   * 重新提交文档解析任务
   * - 解析由 Worker 执行
   * @param {string} documentId 文档编号
   * @returns {ApiResponse<null>} 提交结果，调用方只根据状态码刷新列表
   */
  parse: (documentId: string): Promise<ApiResponse<null>> =>
    request.post<null, ApiResponse<null>>(apiPaths.document.parse(documentId)),

  /**
   * 停止文档解析任务
   * @param {string} documentId 文档编号
   * @returns {ApiResponse<DocumentProgress>} 停止后的解析进度
   */
  stop: (documentId: string): Promise<ApiResponse<DocumentProgress>> =>
    request.post<DocumentProgress, ApiResponse<DocumentProgress>>(apiPaths.document.stop(documentId)),

  /**
   * 把文件直传到预签名地址
   * - 预签名只覆盖 Host
   * - 使用 Blob 切片，避免浏览器自动加上 Content-Type 导致对象存储返回 403
   * - 上传失败时抛出错误
   * @param {string} uploadUrl 预签名地址
   * @param {Blob} body 整包或分片内容
   * @param {{ signal?: AbortSignal; onProgress?: (loaded: number, total: number) => void }} [options] 取消与进度
   * @returns {string} 对象存储返回的 ETag，整包上传可能为空
   */
  putToStorage: async (
    uploadUrl: string,
    body: Blob,
    options?: { signal?: AbortSignal; onProgress?: (loaded: number, total: number) => void },
  ): Promise<string> => {
    const payload = await body.arrayBuffer();
    return putWithProgress(uploadUrl, new Blob([payload]), options);
  },
};

export default documentService;
