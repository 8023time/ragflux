/**
 * 决定这份知识库允许使用哪一个嵌入模型和视觉模型。
 * 只使用用户登记的外部模型，没有绑定时失败。
 * modelKey 同时用于写入和检索，避免不同模型的向量互相比较。
 */
import type { ModelEndpoint } from '@libs/ai';
import type { DatabaseService } from '@libs/shared/database';

type EndpointDeps = {
  database: DatabaseService;
};

/** 用地址和模型名组成写入、检索共用的键，避免不同模型的向量互相比较。
 * @param endpoint 模型地址
 * @returns 模型键
 */
export function modelKey(endpoint: ModelEndpoint): string {
  return `${endpoint.baseUrl.replace(/\/+$/, '')}|${endpoint.model}`;
}

/** 决定知识库使用的嵌入模型。未绑定用户模型时失败。
 * @param deps 数据库
 * @param dataset 知识库上的嵌入模型绑定
 * @returns 嵌入模型地址
 */
export async function embeddingEndpoint(
  deps: EndpointDeps,
  dataset: { userId: string; embedModelId: string | null; embedModel: string },
): Promise<ModelEndpoint> {
  const embedModelId = dataset.embedModelId;
  if (!embedModelId) {
    throw new Error('知识库未绑定嵌入模型');
  }
  const model = await deps.database.client.orm.public.UserModel.where((row) => row.userId.eq(dataset.userId))
    .where((row) => row.id.eq(embedModelId))
    .where((row) => row.kind.eq('embed'))
    .first();
  if (!model || !model.apiKey) {
    throw new Error('知识库未绑定嵌入模型');
  }
  return { baseUrl: model.apiUrl, apiKey: model.apiKey, model: model.modelId };
}

/** 决定知识库使用的视觉模型。没有用户模型编号时失败。
 * @param deps 数据库
 * @param dataset 知识库上的视觉模型绑定
 * @returns 视觉模型地址
 */
export async function visionEndpoint(
  deps: EndpointDeps,
  dataset: { userId: string; visionModelId: string; visionModel: string },
): Promise<ModelEndpoint> {
  if (!dataset.visionModelId) {
    throw new Error('知识库未绑定视觉模型');
  }
  const model = await deps.database.client.orm.public.UserModel.where((row) => row.userId.eq(dataset.userId))
    .where((row) => row.id.eq(dataset.visionModelId))
    .where((row) => row.kind.eq('vision'))
    .first();
  if (!model || !model.apiKey) {
    throw new Error('知识库未绑定视觉模型');
  }
  return { baseUrl: model.apiUrl, apiKey: model.apiKey, model: model.modelId };
}
