import type { RetrievalTestPage, RetrievalTestRequest } from '@ragflux/shared/retrieval';
import type { ApiResponse } from '@ragflux/shared/common';
import { apiPaths } from '@/api/api-paths';
import request from '@/utils/request';

const retrievalService = {
  /**
   * 对知识库执行一次检索测试
   * @param {RetrievalTestRequest} body 知识库、查询文本、召回参数和分页
   * @returns {ApiResponse<RetrievalTestPage>} 当前页命中的分块
   */
  test: (body: RetrievalTestRequest): Promise<ApiResponse<RetrievalTestPage>> =>
    request.post<RetrievalTestPage, ApiResponse<RetrievalTestPage>>(apiPaths.retrieval.test, body),
};

export default retrievalService;
