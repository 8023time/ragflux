/** 对话、嵌入和视觉共用的模型地址。调用方传入用户模型，或使用配置里的默认地址。 */
export type ModelEndpoint = {
  baseUrl: string;
  apiKey: string;
  model: string;
};
