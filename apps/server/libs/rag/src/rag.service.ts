/**
 * 文档流水线给 Worker 用，问答流水线和检索给 API 用。
 * 文档分块和向量由 Worker 在同一个事务里写入 t_chunk，API 只计算查询向量并执行近邻检索。
 * 会话记忆和检索问题规划在 ai，这里只做召回和基于分块的生成。
 */
import { Injectable } from '@nestjs/common';
import type { RetrievalHit } from '@ragflux/shared/retrieval';
import { ChatService, EmbeddingService, type ModelEndpoint, VisionService } from '@libs/ai';
import { DatabaseService, VectorStoreService } from '@libs/shared/database';
import type { DocumentParseMessage } from '@libs/shared/queue';
import { RedisService } from '@libs/shared/redis';
import { StorageService } from '@libs/shared/storage';
import { runQaPipeline, type QaInput } from './generation/qa-pipeline.js';
import { runDocumentPipeline } from './ingestion/document-pipeline.js';
import { retrieveWeighted } from './retrieval/retrieve.js';

@Injectable()
export class RagService {
  constructor(
    private readonly database: DatabaseService,
    private readonly vectorStore: VectorStoreService,
    private readonly storage: StorageService,
    private readonly embedding: EmbeddingService,
    private readonly chat: ChatService,
    private readonly vision: VisionService,
    private readonly redis: RedisService,
  ) {}

  /** Worker 消费解析消息后执行文档流水线。业务失败写在文档状态上；解析锁被占用时抛出，由队列延时重试。
   * @param message 文档解析消息
   */
  async runDocument(message: DocumentParseMessage): Promise<void> {
    await runDocumentPipeline(
      {
        database: this.database,
        vectorStore: this.vectorStore,
        storage: this.storage,
        embedding: this.embedding,
        vision: this.vision,
        redis: this.redis,
      },
      message,
    );
  }

  /** 检索测试召回。问答流水线单独做混合召回，不经过这里。
   * @param datasetId 知识库编号
   * @param endpoint 嵌入模型地址
   * @param query 查询文本
   * @param topK 返回条数
   * @param vectorWeight 向量分数权重
   * @returns 按相关度排序的命中
   */
  retrieve(
    datasetId: string,
    endpoint: ModelEndpoint,
    query: string,
    topK: number,
    vectorWeight = 1,
  ): Promise<RetrievalHit[]> {
    return retrieveWeighted(this.vectorStore, this.embedding, datasetId, endpoint, query, topK, vectorWeight);
  }

  /** 执行问答流水线。onDelta 在生成过程中收到增量文本。
   * @param input 问答输入
   * @returns 完整回答和重排后的命中
   */
  answer(input: QaInput): Promise<{ answer: string; hits: RetrievalHit[] }> {
    return runQaPipeline({ vectorStore: this.vectorStore, embedding: this.embedding, chat: this.chat }, input);
  }
}
