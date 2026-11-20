import { Injectable, NotFoundException } from '@nestjs/common';
import type { DatasetListItem, DatasetPage, DatasetView, ListDatasetRequest } from '@ragflux/shared/dataset';
import { ResponseService } from '@libs/shared/common';
import { EmbeddingService, VisionService } from '@libs/ai';
import type { CreateDatasetDto } from './dto/create-dataset.dto.js';
import type { UpdateDatasetDto } from './dto/update-dataset.dto.js';
import { ModelRepository } from '../model/model.repository.js';
import { DatasetRepository, type DatasetPatch } from './dataset.repository.js';

@Injectable()
export class DatasetService {
  constructor(
    private readonly datasetRepository: DatasetRepository,
    private readonly modelRepository: ModelRepository,
    private readonly responseService: ResponseService,
    private readonly embedding: EmbeddingService,
    private readonly vision: VisionService,
  ) {}

  /**
   * 分页查询当前用户的知识库。页码从 1 开始，每页默认 12 条。
   * 文档数和分块数在这里按当前页汇总，列表不再为每个知识库单独查文档。
   * @param userId 当前用户ID
   * @param query 页码与每页数量
   * @returns 当前页知识库与总数
   */
  async list(userId: string, query: ListDatasetRequest) {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 12;
    const [rows, total] = await Promise.all([
      this.datasetRepository.listByUserId(userId, page, pageSize),
      this.datasetRepository.countByUserId(userId),
    ]);
    const datasetIds = rows.map((row) => row.id);
    const [documentCounts, chunkCounts] = await Promise.all([
      this.datasetRepository.countDocumentsByDatasetIds(datasetIds),
      this.datasetRepository.countChunksByDatasetIds(datasetIds),
    ]);
    const items = rows.map((row) =>
      toListItem(row, documentCounts.get(row.id) ?? 0, chunkCounts.get(row.id) ?? 0),
    );
    return this.responseService.success<DatasetPage>({
      items,
      total: Number(total),
      page,
      pageSize,
    });
  }

  /**
   * 创建知识库，写入当前用户。
   * 模型编号留空，名称写成配置里的默认模型，检索和解析会走这套配置。
   * @param userId 当前用户ID
   * @param body 请求体
   * @returns 创建的知识库
   */
  async create(userId: string, body: CreateDatasetDto) {
    const dataset = await this.datasetRepository.create({
      userId,
      name: body.name,
      description: body.description ?? '',
      chunkStrategy: body.chunkStrategy,
      embedModel: this.embedding.embeddingEndpoint().model,
      visionModel: this.vision.visionEndpoint().model,
    });
    return this.responseService.success<DatasetView>({ id: dataset.id });
  }

  /**
   * 修改名称、描述、解析模板，以及当前用户名下的嵌入模型和视觉模型。
   * @param userId 当前用户ID
   * @param datasetId 知识库ID
   * @param body 请求体
   * @returns 更新后的知识库
   */
  async update(userId: string, datasetId: string, body: UpdateDatasetDto) {
    const patch: DatasetPatch = {};
    if (body.name !== undefined) {
      patch.name = body.name;
    }
    if (body.description !== undefined) {
      patch.description = body.description;
    }
    if (body.chunkStrategy !== undefined) {
      patch.chunkStrategy = body.chunkStrategy;
    }
    if (body.embedModelId !== undefined || body.visionModelId !== undefined) {
      const dataset = await this.datasetRepository.findByUser(userId, datasetId);
      if (!dataset) {
        return this.responseService.error(null, '知识库不存在');
      }
    }
    if (body.embedModelId !== undefined) {
      if (body.embedModelId === null) {
        patch.embedModelId = null;
        if (body.embedModel === undefined) {
          patch.embedModel = '';
        }
      } else {
        const model = await this.modelRepository.findEmbed(userId, body.embedModelId);
        if (!model) {
          throw new NotFoundException('模型不存在');
        }
        patch.embedModelId = model.id;
        if (body.embedModel === undefined) {
          patch.embedModel = model.modelId;
        }
      }
    }
    if (body.embedModel !== undefined) {
      patch.embedModel = body.embedModel;
    }
    if (body.visionModelId !== undefined) {
      if (body.visionModelId === '') {
        patch.visionModelId = '';
        if (body.visionModel === undefined) {
          patch.visionModel = '';
        }
      } else {
        const model = await this.modelRepository.findVision(userId, body.visionModelId);
        if (!model) {
          throw new NotFoundException('模型不存在');
        }
        patch.visionModelId = model.id;
        if (body.visionModel === undefined) {
          patch.visionModel = model.modelId;
        }
      }
    }
    if (body.visionModel !== undefined) {
      patch.visionModel = body.visionModel;
    }
    if (Object.keys(patch).length === 0) {
      return this.responseService.error(null, '没有可更新的内容');
    }

    const dataset = await this.datasetRepository.updateByUser(userId, datasetId, patch);
    if (!dataset) {
      return this.responseService.error(null, '知识库不存在');
    }
    return this.responseService.success<DatasetView>({ id: dataset.id });
  }

  /**
   * 删除当前用户的这一条知识库
   * @param userId 当前用户ID
   * @param datasetId 知识库ID
   * @returns 删除结果
   */
  async remove(userId: string, datasetId: string) {
    const deleted = await this.datasetRepository.deleteByUser(userId, datasetId);
    if (!deleted) {
      return this.responseService.error(null, '知识库不存在');
    }
    return this.responseService.success<null>(null);
  }
}

function toListItem(
  row: {
    id: string;
    name: string;
    description: string;
    chunkStrategy: string;
    embedModel: string;
    embedModelId: string | null;
    visionModel: string;
    visionModelId: string;
    updatedAt: string;
  },
  documentCount: number,
  chunkCount: number,
): DatasetListItem {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    chunkStrategy: row.chunkStrategy,
    embedModel: row.embedModel,
    embedModelId: row.embedModelId,
    visionModel: row.visionModel,
    visionModelId: row.visionModelId,
    updatedAt: row.updatedAt,
    documentCount,
    chunkCount,
  };
}
