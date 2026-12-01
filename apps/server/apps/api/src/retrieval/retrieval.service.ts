/**
 * 检索测试。确认知识库属于当前用户后按权重召回，再分页返回。
 * 不写 t_message。嵌入模型只用知识库绑定的外部模型。
 */
import { Injectable, NotFoundException } from '@nestjs/common';
import type { RetrievalTestPage } from '@ragflux/shared/retrieval';
import { ResponseService } from '@libs/shared/common';
import { RagService } from '@libs/rag';
import { DatasetRepository } from '../dataset/dataset.repository.js';
import { ModelRepository } from '../model/model.repository.js';
import type { RetrievalTestDto } from './dto/retrieval-test.dto.js';

@Injectable()
export class RetrievalService {
  constructor(
    private readonly datasets: DatasetRepository,
    private readonly models: ModelRepository,
    private readonly engine: RagService,
    private readonly responseService: ResponseService,
  ) {}

  /** 测试当前用户知识库的检索效果。
   * @param userId 当前用户编号
   * @param body 检索测试请求体
   * @returns 检索命中结果响应
   */
  async test(userId: string, body: RetrievalTestDto) {
    const dataset = await this.datasets.findByUser(userId, body.datasetId);
    if (!dataset) {
      throw new NotFoundException('知识库不存在');
    }
    const endpoint = dataset.embedModelId ? await this.userEmbedEndpoint(userId, dataset.embedModelId) : null;
    if (!endpoint) {
      return this.responseService.error(null, '请先为知识库绑定嵌入模型');
    }
    const topK = body.topK ?? 10;
    const page = body.page ?? 1;
    const pageSize = body.pageSize ?? 10;
    const threshold = body.similarityThreshold ?? 0;
    const vectorWeight = body.vectorWeight ?? 1;
    try {
      const hits = await this.engine.retrieve(dataset.id, endpoint, body.query, topK, vectorWeight);
      const matched = hits.filter((hit) => hit.score >= threshold);
      const start = (page - 1) * pageSize;
      const data: RetrievalTestPage = {
        items: matched.slice(start, start + pageSize),
        total: matched.length,
        page,
        pageSize,
      };
      return this.responseService.success(data);
    } catch (error) {
      return this.responseService.error(null, error instanceof Error ? error.message : '嵌入模型调用失败');
    }
  }

  private async userEmbedEndpoint(userId: string, embedModelId: string) {
    const model = await this.models.findEmbed(userId, embedModelId);
    if (!model || !model.apiKey) {
      return null;
    }
    return { baseUrl: model.apiUrl, apiKey: model.apiKey, model: model.modelId };
  }
}
