import type { RetrievalHit, RetrievalTestRequest } from '@ragflux/shared/retrieval';
import type { ApiResponse } from '@ragflux/shared/common';
import { apiPaths } from '@/api/api-paths';
import request from '@/utils/request';

const retrievalService = {
  /**
   * 对知识库执行一次检索测试
   * @param {RetrievalTestRequest} body 知识库、查询文本与可选返回条数
   * @returns {ApiResponse<RetrievalHit[]>} 命中的分块
   */
  test: (body: RetrievalTestRequest): Promise<ApiResponse<RetrievalHit[]>> =>
    request.post<RetrievalHit[], ApiResponse<RetrievalHit[]>>(apiPaths.retrieval.test, body),
};

export default retrievalService;
