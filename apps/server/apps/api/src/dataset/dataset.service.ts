import { Injectable, NotFoundException } from '@nestjs/common';
import type {
  DatasetDetail,
  DatasetListItem,
  DatasetPage,
  DatasetView,
  ListDatasetRequest,
} from '@ragflux/shared/dataset';
import { ResponseService } from '@libs/shared/common';
import type { CreateDatasetDto } from './dto/create-dataset.dto.js';
import type { UpdateDatasetDto } from './dto/update-dataset.dto.js';
import { ModelService } from '@app/api/model/model.service.js';
import { DatasetRepository, type DatasetPatch } from './dataset.repository.js';

@Injectable()
export class DatasetService {
  constructor(
    private readonly datasetRepository: DatasetRepository,
    private readonly models: ModelService,
    private readonly responseService: ResponseService,
  ) {}

  /** 查询当前用户的知识库。不存在时返回 null，不抛异常。
   * 文档、分块、会话、检索和问答用它确认归属。
   * @param userId 当前用户编号
   * @param datasetId 知识库编号
   * @returns 知识库记录，不存在时返回 null
   */
  findOwned(userId: string, datasetId: string) {
    return this.datasetRepository.findByUser(userId, datasetId);
  }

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
      this.datasetRepository.listByUserId(userId, page, pageSize),
      this.datasetRepository.countByUserId(userId),
    ]);
    const documentCounts = await this.datasetRepository.countDocumentsByDatasetIds(rows.map((row) => row.id));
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
    const dataset = await this.datasetRepository.create({
      userId,
      name: body.name,
      description: body.description ?? '',
      chunkStrategy: body.chunkStrategy,
      ...models,
    });
    return this.responseService.success<DatasetView>({ id: dataset.id });
  }

  /**
   * 查询当前用户的单个知识库配置
   * - 知识库不存在时返回业务错误
   * @param {string} userId 当前用户编号
   * @param {string} datasetId 知识库编号
   * @returns {ApiResponse<DatasetDetail>} 知识库配置
   */
  async detail(userId: string, datasetId: string) {
    const dataset = await this.datasetRepository.findByUser(userId, datasetId);
    if (!dataset) {
      return this.responseService.error(null, '知识库不存在');
    }
    return this.responseService.success<DatasetDetail>({
      id: dataset.id,
      name: dataset.name,
      description: dataset.description,
      chunkStrategy: dataset.chunkStrategy,
      embedModel: dataset.embedModel,
      embedModelId: dataset.embedModelId,
      visionModel: dataset.visionModel,
      visionModelId: dataset.visionModelId,
    });
  }

  /**
   * 修改名称、描述、解析模板，以及当前用户名下的嵌入模型和视觉模型
   * - 知识库不存在时返回业务错误
   * - 模型不存在时抛出 NotFoundException
   * @param {string} userId 当前用户编号
   * @param {string} datasetId 知识库编号
   * @param {UpdateDatasetDto} body 待更新的配置
   * @returns {ApiResponse<DatasetView>} 更新后的知识库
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
        const model = await this.models.findEmbed(userId, body.embedModelId);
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
        const model = await this.models.findVision(userId, body.visionModelId);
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
   * - 知识库不存在时返回业务错误
   * @param {string} userId 当前用户编号
   * @param {string} datasetId 知识库编号
   * @returns {ApiResponse<null>} null
   */
  async remove(userId: string, datasetId: string) {
    const deleted = await this.datasetRepository.deleteByUser(userId, datasetId);
    if (!deleted) {
      return this.responseService.error(null, '知识库不存在');
    }
    return this.responseService.success<null>(null);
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
        const model = await this.models.findEmbed(userId, body.embedModelId);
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
        const model = await this.models.findVision(userId, body.visionModelId);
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
