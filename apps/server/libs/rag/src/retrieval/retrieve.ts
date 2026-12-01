/**
 * 问题向量持久化在 t_chunk.embedding 中，检索由数据库完成余弦距离排序。
 * 使用 modelKey 和维度隔离不同嵌入模型，避免不同模型的向量互相比较。
 */
import type { RetrievalHit } from '@ragflux/shared/retrieval';
import type { EmbeddingService, ModelEndpoint } from '@libs/ai';
import { VectorStoreService } from '@libs/shared/database';
import { fuseRrf, fuseWeighted } from './hybrid.js';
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

/** 稠密向量和关键词两路召回后用 RRF 融合。问答使用，检索测试仍走纯稠密。
 * @param vectorStore 向量存储
 * @param embedding 嵌入服务
 * @param datasetId 知识库编号
 * @param endpoint 嵌入模型地址
 * @param query 查询文本
 * @param topK 返回条数
 * @returns 融合后的命中
 */
export async function retrieveHybrid(
  vectorStore: VectorStoreService,
  embedding: EmbeddingService,
  datasetId: string,
  endpoint: ModelEndpoint,
  query: string,
  topK: number,
): Promise<RetrievalHit[]> {
  const recall = topK * 3;
  const queryVector = await embedding.embedQuery(endpoint, query.slice(0, 2000));
  const dense = await vectorStore.search(datasetId, modelKey(endpoint), queryVector, recall);
  const sparse = await vectorStore.searchKeyword(datasetId, query, recall);
  return fuseRrf(dense, sparse, topK);
}

/** 检索测试召回。向量权重为 1 时只走稠密召回，为 0 时只走关键词，其余按权重混合。
 * @param vectorStore 向量存储
 * @param embedding 嵌入服务
 * @param datasetId 知识库编号
 * @param endpoint 嵌入模型地址
 * @param query 查询文本
 * @param topK 返回条数
 * @param vectorWeight 向量分数权重
 * @returns 按相关度排序的命中
 */
export async function retrieveWeighted(
  vectorStore: VectorStoreService,
  embedding: EmbeddingService,
  datasetId: string,
  endpoint: ModelEndpoint,
  query: string,
  topK: number,
  vectorWeight: number,
): Promise<RetrievalHit[]> {
  const weight = Math.min(1, Math.max(0, vectorWeight));
  const text = query.slice(0, 2000);
  if (weight <= 0) {
    return vectorStore.searchKeyword(datasetId, text, topK);
  }
  const queryVector = await embedding.embedQuery(endpoint, text);
  const dense = await vectorStore.search(datasetId, modelKey(endpoint), queryVector, topK);
  if (weight >= 1) {
    return dense;
  }
  const sparse = await vectorStore.searchKeyword(datasetId, text, topK);
  return fuseWeighted(dense, sparse, weight, topK);
}
