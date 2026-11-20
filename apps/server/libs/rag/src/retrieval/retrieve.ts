/**
 * 问题向量持久化在 t_chunk.embedding 中，检索由数据库完成余弦距离排序。
 * 使用 modelKey 和维度隔离不同嵌入模型，避免不同模型的向量互相比较。
 */
import type { RetrievalHit } from '@ragflux/shared/retrieval';
import type { EmbeddingService, ModelEndpoint } from '@libs/ai';
import { VectorStoreService } from '@libs/shared/database';
import { modelKey } from '../permission/model-endpoint.js';

/** 计算问题向量，并由数据库按余弦距离召回。modelKey 用来隔离不同嵌入模型。
 * @param vectorStore 向量存储
 * @param embedding 嵌入服务
 * @param datasetId 知识库编号
 * @param endpoint 嵌入模型地址
 * @param query 查询文本
 * @param topK 返回条数
 * @returns 按相关度排序的命中
 */
export async function retrieveChunks(
  vectorStore: VectorStoreService,
  embedding: EmbeddingService,
  datasetId: string,
  endpoint: ModelEndpoint,
  query: string,
  topK: number,
): Promise<RetrievalHit[]> {
  const queryVector = await embedding.embedQuery(endpoint, query.slice(0, 2000));
  const vectorHits = await vectorStore.search(datasetId, modelKey(endpoint), queryVector, topK);
  return vectorHits;
}
