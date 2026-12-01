import type {
  CreateModelRequest,
  ListModelRequest,
  ModelPage,
  ModelView,
  TestModelRequest,
  TestModelResult,
  UpdateModelRequest,
} from '@ragflux/shared/model';
import type { ApiResponse } from '@ragflux/shared/common';
import { apiPaths } from '@/api/api-paths';
import request from '@/utils/request';

const modelService = {
  /**
   * 分页列出当前用户的对话模型
   * - 不含密钥
   * @param {ListModelRequest} [query] 页码与每页数量
   * @returns {ApiResponse<ModelPage>} 当前页对话模型与总数
   */
  listChat: (query: ListModelRequest = {}): Promise<ApiResponse<ModelPage>> =>
    request.get<ModelPage, ApiResponse<ModelPage>>(apiPaths.chatModels.list, { params: query }),

  /**
   * 创建对话模型
   * @param {CreateModelRequest} body 名称、模型标识、接口地址与可选密钥
   * @returns {ApiResponse<ModelView>} 新建的对话模型
   */
  createChat: (body: CreateModelRequest): Promise<ApiResponse<ModelView>> =>
    request.post<ModelView, ApiResponse<ModelView>>(apiPaths.chatModels.create, body),

  /**
   * 更新对话模型
   * - 未传入的字段保持原值。密钥留空时不要传入
   * @param {string} id 模型编号
   * @param {UpdateModelRequest} body 要修改的字段
   * @returns {ApiResponse<ModelView>} 更新后的对话模型
   */
  updateChat: (id: string, body: UpdateModelRequest): Promise<ApiResponse<ModelView>> =>
    request.patch<ModelView, ApiResponse<ModelView>>(apiPaths.chatModels.update(id), body),

  /**
   * 删除对话模型
   * @param {string} id 模型编号
   * @returns {ApiResponse<null>} null
   */
  deleteChat: (id: string): Promise<ApiResponse<null>> =>
    request.delete<null, ApiResponse<null>>(apiPaths.chatModels.delete(id)),

  /**
   * 分页列出当前用户的嵌入模型
   * - 不含密钥
   * @param {ListModelRequest} [query] 页码与每页数量
   * @returns {ApiResponse<ModelPage>} 当前页嵌入模型与总数
   */
  listEmbed: (query: ListModelRequest = {}): Promise<ApiResponse<ModelPage>> =>
    request.get<ModelPage, ApiResponse<ModelPage>>(apiPaths.embedModels.list, { params: query }),

  /**
   * 创建嵌入模型
   * @param {CreateModelRequest} body 名称、模型标识、接口地址与可选密钥
   * @returns {ApiResponse<ModelView>} 新建的嵌入模型
   */
  createEmbed: (body: CreateModelRequest): Promise<ApiResponse<ModelView>> =>
    request.post<ModelView, ApiResponse<ModelView>>(apiPaths.embedModels.create, body),

  /**
   * 更新嵌入模型
   * - 未传入的字段保持原值。密钥留空时不要传入
   * @param {string} id 模型编号
   * @param {UpdateModelRequest} body 要修改的字段
   * @returns {ApiResponse<ModelView>} 更新后的嵌入模型
   */
  updateEmbed: (id: string, body: UpdateModelRequest): Promise<ApiResponse<ModelView>> =>
    request.patch<ModelView, ApiResponse<ModelView>>(apiPaths.embedModels.update(id), body),

  /**
   * 删除嵌入模型
   * @param {string} id 模型编号
   * @returns {ApiResponse<null>} null
   */
  deleteEmbed: (id: string): Promise<ApiResponse<null>> =>
    request.delete<null, ApiResponse<null>>(apiPaths.embedModels.delete(id)),

  /**
   * 分页列出当前用户的视觉模型
   * - 不含密钥
   * @param {ListModelRequest} [query] 页码与每页数量
   * @returns {ApiResponse<ModelPage>} 当前页视觉模型与总数
   */
  listVision: (query: ListModelRequest = {}): Promise<ApiResponse<ModelPage>> =>
    request.get<ModelPage, ApiResponse<ModelPage>>(apiPaths.visionModels.list, { params: query }),

  /**
   * 创建视觉模型
   * @param {CreateModelRequest} body 名称、模型标识、接口地址与可选密钥
   * @returns {ApiResponse<ModelView>} 新建的视觉模型
   */
  createVision: (body: CreateModelRequest): Promise<ApiResponse<ModelView>> =>
    request.post<ModelView, ApiResponse<ModelView>>(apiPaths.visionModels.create, body),

  /**
   * 更新视觉模型
   * - 未传入的字段保持原值。密钥留空时不要传入
   * @param {string} id 模型编号
   * @param {UpdateModelRequest} body 要修改的字段
   * @returns {ApiResponse<ModelView>} 更新后的视觉模型
   */
  updateVision: (id: string, body: UpdateModelRequest): Promise<ApiResponse<ModelView>> =>
    request.patch<ModelView, ApiResponse<ModelView>>(apiPaths.visionModels.update(id), body),

  /**
   * 删除视觉模型
   * @param {string} id 模型编号
   * @returns {ApiResponse<null>} null
   */
  deleteVision: (id: string): Promise<ApiResponse<null>> =>
    request.delete<null, ApiResponse<null>>(apiPaths.visionModels.delete(id)),

  /**
   * 使用未保存的连接信息测试对话模型连通性
   * @param {TestModelRequest} body 模型标识、接口地址与密钥
   * @returns {ApiResponse<TestModelResult>} 连通性测试结果
   */
  testChat: (body: TestModelRequest): Promise<ApiResponse<TestModelResult>> =>
    request.post<TestModelResult, ApiResponse<TestModelResult>>(apiPaths.models.testChat, body),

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
