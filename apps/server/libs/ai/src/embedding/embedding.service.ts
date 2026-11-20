import { OpenAIEmbeddings } from '@langchain/openai';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { AppConfig } from '@libs/shared/config';
import { guard } from '../ai.helper.js';
import type { ModelEndpoint } from '../ai.type.js';

/**
 * 嵌入调用。默认地址来自配置；知识库绑定了用户模型时，由调用方传入那一条地址。
 * 检索向量不在这里落库，文档向量由 RAG 引擎写入。
 * 失败时只抛出简短中文错误，密钥和第三方原文留在日志里并会打码。
 */
@Injectable()
export class EmbeddingService {
  constructor(private readonly configService: ConfigService<AppConfig, true>) {}

  /** 读取配置中的嵌入模型。知识库没有绑定用户模型时用这一条。
   * @returns 嵌入模型地址
   */
  embeddingEndpoint(): ModelEndpoint {
    const embedding = this.configService.get('llm', { infer: true }).embedding;
    return { baseUrl: embedding.baseUrl, apiKey: embedding.apiKey, model: embedding.model };
  }

  /** 嵌入一条文本。
   * @param endpoint 嵌入模型地址
   * @param text 待嵌入的文本
   * @returns 向量。空向量会视为调用失败
   */
  async embedQuery(endpoint: ModelEndpoint, text: string): Promise<number[]> {
    return guard(endpoint, '嵌入模型调用失败', async () => {
      const vectors = await embeddings(endpoint).embedQuery(text);
      if (vectors.length === 0) {
        throw new Error('空向量');
      }
      return vectors;
    });
  }

  /** 同一批文本共用一次嵌入请求。
   * @param endpoint 嵌入模型地址
   * @param texts 待嵌入的文本。空数组不会发起请求
   * @returns 与文本顺序对应的向量
   */
  async embedDocuments(endpoint: ModelEndpoint, texts: string[]): Promise<number[][]> {
    if (texts.length === 0) {
      return [];
    }
    return guard(endpoint, '嵌入模型调用失败', () => embeddings(endpoint).embedDocuments(texts));
  }

  /** 测试嵌入模型。成功返回向量即可，不落库。
   * @param endpoint 嵌入模型地址
   */
  async testEmbedding(endpoint: ModelEndpoint): Promise<void> {
    await this.embedQuery(endpoint, 'ping');
  }
}

/** 创建嵌入客户端。
 * @param endpoint 嵌入模型地址
 * @returns 嵌入客户端
 */
function embeddings(endpoint: ModelEndpoint) {
  return new OpenAIEmbeddings({
    model: endpoint.model,
    apiKey: endpoint.apiKey,
    timeout: 30_000,
    configuration: { baseURL: endpoint.baseUrl.replace(/\/+$/, '') },
  });
}
