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

/** 模型视图。页面只展示名称并用编号删除，不返回地址、密钥和时间。 */
export interface ModelView {
  id: string;
  name: string;
}

/** 模型连通性测试结果。 */
export interface TestModelResult {
  ok: true;
}

/** 服务端配置中的默认嵌入模型和视觉模型，只包含模型标识。 */
export interface DefaultModels {
  embed: {
    modelId: string;
  };
  vision: {
    modelId: string;
  };
}
