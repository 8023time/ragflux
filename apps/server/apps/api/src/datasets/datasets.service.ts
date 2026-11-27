import { Injectable } from '@nestjs/common';
import type { DatasetListItem, DatasetPage, DatasetView, ListDatasetRequest } from '@ragflux/shared/dataset';
import { ResponseService } from '@libs/shared/common';
import { EmbeddingService, VisionService } from '@libs/ai';
import type { CreateDatasetDto } from './dto/create-dataset.dto.js';
import { DatasetsRepository } from './datasets.repository.js';

@Injectable()
export class DatasetsService {
  constructor(
    private readonly datasetsRepository: DatasetsRepository,
    private readonly responseService: ResponseService,
    private readonly embedding: EmbeddingService,
    private readonly vision: VisionService,
  ) {}

  /**
   * 分页查询当前用户的知识库
   * - 页码从 1 开始，每页默认 12 条
   * - 文档数按当前页汇总
   * - 不返回视觉模型、嵌入模型和分块字段
   * @param {string} userId 当前用户编号
   * @param {ListDatasetRequest} query 页码与每页数量
   * @returns {ApiResponse<DatasetPage>} 当前页知识库与总数
   */
  async list(userId: string, query: ListDatasetRequest) {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 12;
    const [rows, total] = await Promise.all([
      this.datasetsRepository.listByUserId(userId, page, pageSize),
      this.datasetsRepository.countByUserId(userId),
    ]);
    const documentCounts = await this.datasetsRepository.countDocumentsByDatasetIds(rows.map((row) => row.id));
    const items = rows.map((row) => toListItem(row, documentCounts.get(row.id) ?? 0));
    return this.responseService.success<DatasetPage>({
      items,
      total: Number(total),
      page,
      pageSize,
    });
  }

  /**
   * 创建知识库，写入当前用户
   * - 模型编号留空，名称写成配置里的默认模型
   * @param {string} userId 当前用户编号
   * @param {CreateDatasetDto} body 名称、描述与切分策略
   * @returns {ApiResponse<DatasetView>} 新建的知识库
   */
  async create(userId: string, body: CreateDatasetDto) {
    const dataset = await this.datasetsRepository.create({
      userId,
      name: body.name,
      description: body.description ?? '',
      chunkStrategy: body.chunkStrategy,
      embedModel: this.embedding.embeddingEndpoint().model,
      visionModel: this.vision.visionEndpoint().model,
    });
    return this.responseService.success<DatasetView>({ id: dataset.id });
  }
}

function toListItem(
  row: {
    id: string;
    name: string;
    description: string;
    updatedAt: string;
  },
  documentCount: number,
): DatasetListItem {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    updatedAt: row.updatedAt,
    documentCount,
  };
}
