import type {
  BatchUpdateChunkRequest,
  ChunkPage,
  ChunkView,
  ListChunkRequest,
  UpdateChunkRequest,
} from '@ragflux/shared/chunk';
import type { ApiResponse } from '@ragflux/shared/common';
import { apiPaths } from '@/api/api-paths';
import request from '@/utils/request';

const chunkService = {
  /**
   * 分页查询文档的分块
   * @param {string} documentId 文档编号
   * @param {ListChunkRequest} query 页码与每页数量
   * @returns {ApiResponse<ChunkPage>} 当前页分块与总数
   */
  list: (documentId: string, query: ListChunkRequest = {}): Promise<ApiResponse<ChunkPage>> =>
    request.get<ChunkPage, ApiResponse<ChunkPage>>(apiPaths.chunks.list(documentId), { params: query }),

  /**
   * 批量启用或禁用分块
   * @param {BatchUpdateChunkRequest} body 分块编号与启用状态
   * @returns {ApiResponse<null>} null
   */
  batchUpdate: (body: BatchUpdateChunkRequest): Promise<ApiResponse<null>> =>
    request.put<null, ApiResponse<null>>(apiPaths.chunks.batchUpdate, body),

  /**
   * 修改分块内容或启用状态
   * - 不会重新切分文档
   * @param {string} chunkId 分块编号
   * @param {UpdateChunkRequest} body 待更新的内容或启用状态
   * @returns {ApiResponse<ChunkView>} 更新后的分块
   */
  update: (chunkId: string, body: UpdateChunkRequest): Promise<ApiResponse<ChunkView>> =>
    request.put<ChunkView, ApiResponse<ChunkView>>(apiPaths.chunks.update(chunkId), body),
};

export default chunkService;
