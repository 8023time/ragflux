import type {
  CreateDatasetRequest,
  DatasetDetail,
  DatasetPage,
  DatasetView,
  ListDatasetRequest,
  UpdateDatasetRequest,
} from '@ragflux/shared/dataset';
import type { ApiResponse } from '@ragflux/shared/common';
import { apiPaths } from '@/api/api-paths';
import request from '@/utils/request';

const datasetService = {
  /**
   * 分页查询当前用户的知识库
   * @param {ListDatasetRequest} query 页码与每页数量
   * @param {{ skipGlobalErrorToast?: boolean }} [config] 传入时由调用方自己提示错误
   * @returns {ApiResponse<DatasetPage>} 当前页知识库与总数
   */
  list: (
    query: ListDatasetRequest = {},
    config?: { skipGlobalErrorToast?: boolean },
  ): Promise<ApiResponse<DatasetPage>> =>
    request.get<DatasetPage, ApiResponse<DatasetPage>>(apiPaths.datasets.list, {
      params: query,
      skipGlobalErrorToast: config?.skipGlobalErrorToast,
    }),

  /**
   * 创建知识库
   * - 模型编号必须属于当前用户
   * @param {CreateDatasetRequest} body 名称、描述、切分策略与模型
   * @returns {ApiResponse<DatasetView>} 新建的知识库
   */
  create: (body: CreateDatasetRequest): Promise<ApiResponse<DatasetView>> =>
    request.post<DatasetView, ApiResponse<DatasetView>>(apiPaths.datasets.create, body),

  /**
   * 查询单个知识库配置
   * @param {string} datasetId 知识库编号
   * @returns {ApiResponse<DatasetDetail>} 知识库配置
   */
  detail: (datasetId: string): Promise<ApiResponse<DatasetDetail>> =>
    request.get<DatasetDetail, ApiResponse<DatasetDetail>>(apiPaths.dataset.detail(datasetId)),

  /**
   * 修改知识库配置
   * - 模型编号必须属于当前用户
   * @param {string} datasetId 知识库编号
   * @param {UpdateDatasetRequest} body 待更新的配置
   * @returns {ApiResponse<DatasetView>} 更新后的知识库
   */
  update: (datasetId: string, body: UpdateDatasetRequest): Promise<ApiResponse<DatasetView>> =>
    request.put<DatasetView, ApiResponse<DatasetView>>(apiPaths.dataset.update(datasetId), body),

  /**
   * 删除知识库
   * @param {string} datasetId 知识库编号
   * @returns {ApiResponse<null>} null
   */
  delete: (datasetId: string): Promise<ApiResponse<null>> =>
    request.delete<null, ApiResponse<null>>(apiPaths.dataset.delete(datasetId)),
};

export default datasetService;
