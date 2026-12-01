import { Injectable, NotFoundException } from '@nestjs/common';
import type { DatasetListItem, DatasetPage, DatasetView, ListDatasetRequest } from '@ragflux/shared/dataset';
import { ResponseService } from '@libs/shared/common';
import type { CreateDatasetDto } from './dto/create-dataset.dto.js';
import { ModelRepository } from '../model/model.repository.js';
import { DatasetsRepository } from './datasets.repository.js';

@Injectable()
export class DatasetsService {
  constructor(
    private readonly datasetsRepository: DatasetsRepository,
    private readonly modelRepository: ModelRepository,
    private readonly responseService: ResponseService,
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
   * - 同时绑定用户登记的嵌入模型与视觉模型，模型不存在时抛出 NotFoundException
   * @param {string} userId 当前用户编号
   * @param {CreateDatasetDto} body 名称、描述、切分策略与模型
   * @returns {ApiResponse<DatasetView>} 新建的知识库
   */
  async create(userId: string, body: CreateDatasetDto) {
    const models = await this.resolveModels(userId, body);
    const dataset = await this.datasetsRepository.create({
      userId,
      name: body.name,
      description: body.description ?? '',
      chunkStrategy: body.chunkStrategy,
      ...models,
    });
    return this.responseService.success<DatasetView>({ id: dataset.id });
  }

  /**
   * 校验并解析创建时绑定的模型
   * - 模型必须属于当前用户，否则抛出 NotFoundException
   * - 同时解析出内部编号与供应商模型标识（展示名）
   * @param {string} userId 当前用户编号
   * @param {CreateDatasetDto} body 创建请求
   * @returns {object} 解析后的模型字段
   */
  private async resolveModels(userId: string, body: CreateDatasetDto) {
    const models: {
      embedModelId?: string | null;
      embedModel?: string;
      visionModelId?: string;
      visionModel?: string;
    } = {};

    if (body.embedModelId !== undefined) {
      if (body.embedModelId === null) {
        models.embedModelId = null;
        if (body.embedModel === undefined) models.embedModel = '';
      } else {
        const model = await this.modelRepository.findEmbed(userId, body.embedModelId);
        if (!model) throw new NotFoundException('模型不存在');
        models.embedModelId = model.id;
        if (body.embedModel === undefined) models.embedModel = model.modelId;
      }
    }
    if (body.embedModel !== undefined) models.embedModel = body.embedModel;

    if (body.visionModelId !== undefined) {
      if (body.visionModelId === '') {
        models.visionModelId = '';
        if (body.visionModel === undefined) models.visionModel = '';
      } else {
        const model = await this.modelRepository.findVision(userId, body.visionModelId);
        if (!model) throw new NotFoundException('模型不存在');
        models.visionModelId = model.id;
        if (body.visionModel === undefined) models.visionModel = model.modelId;
      }
    }
    if (body.visionModel !== undefined) models.visionModel = body.visionModel;

    return models;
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
