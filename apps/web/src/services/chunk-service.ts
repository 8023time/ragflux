import type { ChunkView, UpdateChunkRequest } from '@ragflux/shared/chunk';
import type { ApiResponse } from '@ragflux/shared/common';
import { apiPaths } from '@/api/api-paths';
import request from '@/utils/request';

const chunkService = {
  /**
   * 列出文档的全部分块
   * @param {string} documentId 文档编号
   * @returns {ApiResponse<ChunkView[]>} 分块列表
   */
  list: (documentId: string): Promise<ApiResponse<ChunkView[]>> =>
    request.get<ChunkView[], ApiResponse<ChunkView[]>>(apiPaths.documents.chunks(documentId)),

  /**
   * 修改分块内容或启用状态
   * - 不会重新切分文档
   * @param {string} chunkId 分块编号
   * @param {UpdateChunkRequest} body 待更新的内容或启用状态
   * @returns {ApiResponse<ChunkView>} 更新后的分块
   */
  update: (chunkId: string, body: UpdateChunkRequest): Promise<ApiResponse<ChunkView>> =>
    request.put<ChunkView, ApiResponse<ChunkView>>(apiPaths.chunks.detail(chunkId), body),
};

export default chunkService;
