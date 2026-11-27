import { Injectable, NotFoundException } from '@nestjs/common';
import type { DatasetDetail, DatasetView } from '@ragflux/shared/dataset';
import { ResponseService } from '@libs/shared/common';
import type { UpdateDatasetDto } from './dto/update-dataset.dto.js';
import { ModelRepository } from '../model/model.repository.js';
import { DatasetRepository, type DatasetPatch } from './dataset.repository.js';

@Injectable()
export class DatasetService {
  constructor(
    private readonly datasetRepository: DatasetRepository,
    private readonly modelRepository: ModelRepository,
    private readonly responseService: ResponseService,
  ) {}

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
}
