/** 分页查询当前用户的嵌入模型或视觉模型。页码从 1 开始，省略时由服务端使用默认页。 */
export interface ListModelRequest {
  page?: number;
  pageSize?: number;
}

/** 创建嵌入模型或视觉模型。 */
export interface CreateModelRequest {
  name: string;
  modelId: string;
  apiUrl: string;
  apiKey?: string;
}

/** 修改模型。未传入的字段保持原值。 */
export interface UpdateModelRequest {
  name?: string;
  modelId?: string;
  apiUrl?: string;
  apiKey?: string;
}

/** 使用未保存的连接信息执行一次最小模型请求。 */
export interface TestModelRequest {
  modelId: string;
  apiUrl: string;
  apiKey: string;
}

/**
 * 用户模型。
 * 返回名称、供应商模型标识、接口前缀和创建、更新时间，供列表展示和编辑回填。
 * 不返回密钥。
 */
export interface ModelView {
  id: string;
  name: string;
  /** 供应商模型标识，不是模型记录编号。 */
  modelId: string;
  apiUrl: string;
  createdAt: string;
  updatedAt: string;
}

/** 用户模型分页结果。 */
export interface ModelPage {
  items: ModelView[];
  total: number;
  page: number;
  pageSize: number;
}

/** 模型连通性测试结果。 */
export interface TestModelResult {
  ok: true;
}
