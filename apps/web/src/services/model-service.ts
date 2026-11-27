import type {
  CreateModelRequest,
  DefaultModels,
  ModelView,
  TestModelRequest,
  TestModelResult,
} from '@ragflux/shared/model';
import type { ApiResponse } from '@ragflux/shared/common';
import { apiPaths } from '@/api/api-paths';
import request from '@/utils/request';

const modelService = {
  /**
   * 获取服务端配置的默认嵌入模型与视觉模型
   * @returns {ApiResponse<DefaultModels>} 默认模型标识
   */
  listDefaults: (): Promise<ApiResponse<DefaultModels>> =>
    request.get<DefaultModels, ApiResponse<DefaultModels>>(apiPaths.models.defaults),

  /**
   * 列出当前用户的嵌入模型
   * - 不含完整密钥
   * @returns {ApiResponse<ModelView[]>} 嵌入模型列表
   */
  listEmbed: (): Promise<ApiResponse<ModelView[]>> =>
    request.get<ModelView[], ApiResponse<ModelView[]>>(apiPaths.embedModels.list),

  /**
   * 创建嵌入模型
   * @param {CreateModelRequest} body 名称、模型标识、接口地址与可选密钥
   * @returns {ApiResponse<ModelView>} 新建的嵌入模型
   */
  createEmbed: (body: CreateModelRequest): Promise<ApiResponse<ModelView>> =>
    request.post<ModelView, ApiResponse<ModelView>>(apiPaths.embedModels.create, body),

  /**
   * 删除嵌入模型
   * @param {string} id 模型编号
   * @returns {ApiResponse<null>} null
   */
  deleteEmbed: (id: string): Promise<ApiResponse<null>> =>
    request.delete<null, ApiResponse<null>>(apiPaths.embedModels.delete(id)),

  /**
   * 列出当前用户的视觉模型
   * - 不含完整密钥
   * @returns {ApiResponse<ModelView[]>} 视觉模型列表
   */
  listVision: (): Promise<ApiResponse<ModelView[]>> =>
    request.get<ModelView[], ApiResponse<ModelView[]>>(apiPaths.visionModels.list),

  /**
   * 创建视觉模型
   * @param {CreateModelRequest} body 名称、模型标识、接口地址与可选密钥
   * @returns {ApiResponse<ModelView>} 新建的视觉模型
   */
  createVision: (body: CreateModelRequest): Promise<ApiResponse<ModelView>> =>
    request.post<ModelView, ApiResponse<ModelView>>(apiPaths.visionModels.create, body),

  /**
   * 删除视觉模型
   * @param {string} id 模型编号
   * @returns {ApiResponse<null>} null
   */
  deleteVision: (id: string): Promise<ApiResponse<null>> =>
    request.delete<null, ApiResponse<null>>(apiPaths.visionModels.delete(id)),

  /**
   * 使用未保存的连接信息测试嵌入模型连通性
   * @param {TestModelRequest} body 模型标识、接口地址与密钥
   * @returns {ApiResponse<TestModelResult>} 连通性测试结果
   */
  testEmbed: (body: TestModelRequest): Promise<ApiResponse<TestModelResult>> =>
    request.post<TestModelResult, ApiResponse<TestModelResult>>(apiPaths.models.testEmbed, body),

  /**
   * 使用未保存的连接信息测试视觉模型连通性
   * @param {TestModelRequest} body 模型标识、接口地址与密钥
   * @returns {ApiResponse<TestModelResult>} 连通性测试结果
   */
  testVision: (body: TestModelRequest): Promise<ApiResponse<TestModelResult>> =>
    request.post<TestModelResult, ApiResponse<TestModelResult>>(apiPaths.models.testVision, body),
};

export default modelService;
