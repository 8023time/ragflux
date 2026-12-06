/**
 * 检索测试。确认知识库属于当前用户后按权重召回，再分页返回。
 * 不写 t_message。嵌入模型只用知识库绑定的外部模型。
 */
import { Injectable, NotFoundException } from '@nestjs/common';
import type { RetrievalTestPage } from '@ragflux/shared/retrieval';
import { ResponseService } from '@libs/shared/common';
import { RagService } from '@libs/rag';
import { DatasetService } from '@app/api/dataset/dataset.service.js';
import { ModelService } from '@app/api/model/model.service.js';
import type { RetrievalTestDto } from './dto/retrieval-test.dto.js';

@Injectable()
export class RetrievalService {
  constructor(
    private readonly datasets: DatasetService,
    private readonly models: ModelService,
    private readonly engine: RagService,
    private readonly responseService: ResponseService,
  ) {}

  /** 测试当前用户知识库的检索效果。
   * @param userId 当前用户编号
   * @param body 检索测试请求体
   * @returns 检索命中结果响应
   */
  async test(userId: string, body: RetrievalTestDto) {
    const dataset = await this.datasets.findOwned(userId, body.datasetId);
    if (!dataset) {
      throw new NotFoundException('知识库不存在');
    }
    const endpoint = await this.models.embedEndpoint(userId, dataset.embedModelId);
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
}
