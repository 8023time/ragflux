import type {
  BatchDocumentStatusRequest,
  CreateUploadUrlRequest,
  DocumentLink,
  DocumentProgress,
  DocumentView,
  RegisterDocumentRequest,
  UpdateDocumentRequest,
  UploadUrlResponse,
} from '@ragflux/shared/document';
import type { ApiResponse } from '@ragflux/shared/common';
import { apiPaths } from '@/api/api-paths';
import request from '@/utils/request';

const documentService = {
  /**
   * 申请原文件的预签名上传地址
   * @param {CreateUploadUrlRequest} body 文件名与大小
   * @returns {ApiResponse<UploadUrlResponse>} 预签名地址
   */
  createUploadUrl: (body: CreateUploadUrlRequest): Promise<ApiResponse<UploadUrlResponse>> =>
    request.post<UploadUrlResponse, ApiResponse<UploadUrlResponse>>(apiPaths.documents.createUploadUrl, body),

  /**
   * 列出知识库下的文档
   * @param {string} datasetId 知识库编号
   * @returns {ApiResponse<DocumentView[]>} 文档列表
   */
  list: (datasetId: string): Promise<ApiResponse<DocumentView[]>> =>
    request.get<DocumentView[], ApiResponse<DocumentView[]>>(apiPaths.datasets.listDocuments(datasetId)),

  /**
   * 在直传完成后登记文档
   * - 此时尚未解析
   * @param {string} datasetId 知识库编号
   * @param {RegisterDocumentRequest} body 文件名、对象键与大小
   * @returns {ApiResponse<DocumentView>} 登记后的文档
   */
  register: (datasetId: string, body: RegisterDocumentRequest): Promise<ApiResponse<DocumentView>> =>
    request.post<DocumentView, ApiResponse<DocumentView>>(apiPaths.datasets.registerDocument(datasetId), body),

  /**
   * 获取文档详情
   * @param {string} documentId 文档编号
   * @returns {ApiResponse<DocumentView>} 文档视图
   */
  get: (documentId: string): Promise<ApiResponse<DocumentView>> =>
    request.get<DocumentView, ApiResponse<DocumentView>>(apiPaths.documents.detail(documentId)),

  /**
   * 修改文档启用状态
   * @param {string} documentId 文档编号
   * @param {UpdateDocumentRequest} body 是否启用
   * @returns {ApiResponse<DocumentView>} 更新后的文档
   */
  update: (documentId: string, body: UpdateDocumentRequest): Promise<ApiResponse<DocumentView>> =>
    request.put<DocumentView, ApiResponse<DocumentView>>(apiPaths.documents.update(documentId), body),

  /**
   * 删除文档及其存储对象
   * @param {string} documentId 文档编号
   * @returns {ApiResponse<null>} null
   */
  delete: (documentId: string): Promise<ApiResponse<null>> =>
    request.delete<null, ApiResponse<null>>(apiPaths.documents.delete(documentId)),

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
    request.post<DocumentProgress[], ApiResponse<DocumentProgress[]>>(apiPaths.documents.batchStatus, body, config),

  /**
   * 获取文档预览链接
   * @param {string} documentId 文档编号
   * @param {{ skipGlobalErrorToast?: boolean }} [config] 传入时由调用方自己提示错误
   * @returns {ApiResponse<DocumentLink>} 限时预览地址
   */
  preview: (
    documentId: string,
    config?: { skipGlobalErrorToast?: boolean },
  ): Promise<ApiResponse<DocumentLink>> =>
    request.get<DocumentLink, ApiResponse<DocumentLink>>(apiPaths.documents.preview(documentId), config),

  /**
   * 获取文档下载链接
   * @param {string} documentId 文档编号
   * @returns {ApiResponse<DocumentLink>} 限时下载地址
   */
  download: (documentId: string): Promise<ApiResponse<DocumentLink>> =>
    request.get<DocumentLink, ApiResponse<DocumentLink>>(apiPaths.documents.download(documentId)),

  /**
   * 重新提交文档解析任务
   * - 解析由 Worker 执行
   * @param {string} documentId 文档编号
   * @returns {ApiResponse<null>} 提交结果，调用方只根据状态码刷新列表
   */
  parse: (documentId: string): Promise<ApiResponse<null>> =>
    request.post<null, ApiResponse<null>>(apiPaths.documents.parse(documentId)),

  /**
   * 停止文档解析任务
   * @param {string} documentId 文档编号
   * @returns {ApiResponse<DocumentProgress>} 停止后的解析进度
   */
  stop: (documentId: string): Promise<ApiResponse<DocumentProgress>> =>
    request.post<DocumentProgress, ApiResponse<DocumentProgress>>(apiPaths.documents.stop(documentId)),

  /**
   * 把文件直传到预签名地址
   * - 预签名只覆盖 Host
   * - 使用 ArrayBuffer，避免浏览器自动加上 Content-Type 导致对象存储返回 403
   * - 上传失败时抛出错误
   * @param {UploadUrlResponse} upload 预签名上传信息
   * @param {File} file 待上传文件
   * @returns {void} 无返回值
   */
  putToStorage: async (upload: UploadUrlResponse, file: File): Promise<void> => {
    const body = await file.arrayBuffer();
    const res = await fetch(upload.uploadUrl, {
      method: upload.method,
      body,
    });
    if (!res.ok) throw new Error('文件上传失败');
  },
};

export default documentService;
