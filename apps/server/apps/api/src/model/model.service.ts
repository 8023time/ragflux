/**
 * 用户登记的外部对话、嵌入和视觉模型，以及连通性测试。
 * 列表分页返回名称、模型标识、接口地址和创建、更新时间，不返回密钥。测试请求不落库。
 * 别人的模型和不存在的模型都是 404。
 */
import { Injectable, NotFoundException } from '@nestjs/common';
import type { ListModelRequest, ModelPage, ModelView, TestModelResult } from '@ragflux/shared/model';
import { ResponseService } from '@libs/shared/common';
import { ChatService, EmbeddingService, VisionService } from '@libs/ai';
import type { CreateChatModelDto } from './dto/create-chat-model.dto.js';
import type { CreateEmbedModelDto } from './dto/create-embed-model.dto.js';
import type { CreateVisionModelDto } from './dto/create-vision-model.dto.js';
import type { TestChatModelDto } from './dto/test-chat-model.dto.js';
import type { TestEmbedModelDto } from './dto/test-embed-model.dto.js';
import type { TestVisionModelDto } from './dto/test-vision-model.dto.js';
import type { UpdateChatModelDto } from './dto/update-chat-model.dto.js';
import type { UpdateEmbedModelDto } from './dto/update-embed-model.dto.js';
import type { UpdateVisionModelDto } from './dto/update-vision-model.dto.js';
import { ModelRepository, type ModelPatch } from './model.repository.js';

@Injectable()
export class ModelService {
  constructor(
    private readonly repository: ModelRepository,
    private readonly responseService: ResponseService,
    private readonly chat: ChatService,
    private readonly embedding: EmbeddingService,
    private readonly vision: VisionService,
  ) {}

  /** 分页列出当前用户的对话模型。
   * @param userId 当前用户编号
   * @param query 页码与每页数量
   * @returns 当前页模型与总数。不含密钥
   */
  async listChat(userId: string, query: ListModelRequest) {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 10;
    const [rows, total] = await Promise.all([
      this.repository.listChat(userId, page, pageSize),
      this.repository.countChat(userId),
    ]);
    return this.responseService.success<ModelPage>({
      items: rows.map(toView),
      total: Number(total),
      page,
      pageSize,
    });
  }

  /** 分页列出当前用户的嵌入模型。
   * @param userId 当前用户编号
   * @param query 页码与每页数量
   * @returns 当前页模型与总数。不含密钥
   */
  async listEmbed(userId: string, query: ListModelRequest) {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 10;
    const [rows, total] = await Promise.all([
      this.repository.listEmbed(userId, page, pageSize),
      this.repository.countEmbed(userId),
    ]);
    return this.responseService.success<ModelPage>({
      items: rows.map(toView),
      total: Number(total),
      page,
      pageSize,
    });
  }

  /** 分页列出当前用户的视觉模型。
   * @param userId 当前用户编号
   * @param query 页码与每页数量
   * @returns 当前页模型与总数。不含密钥
   */
  async listVision(userId: string, query: ListModelRequest) {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 10;
    const [rows, total] = await Promise.all([
      this.repository.listVision(userId, page, pageSize),
      this.repository.countVision(userId),
    ]);
    return this.responseService.success<ModelPage>({
      items: rows.map(toView),
      total: Number(total),
      page,
      pageSize,
    });
  }

  /** 创建当前用户的对话模型。
   * @param userId 当前用户编号
   * @param body 模型请求体
   * @returns 新建的模型。不含密钥
   */
  async createChat(userId: string, body: CreateChatModelDto) {
    const row = await this.repository.createChat({
      userId,
      name: body.name,
      modelId: body.modelId,
      apiUrl: body.apiUrl,
      apiKey: body.apiKey ?? '',
    });
    return this.responseService.success<ModelView>(toView(row));
  }

  /** 创建当前用户的嵌入模型。
   * @param userId 当前用户编号
   * @param body 模型请求体
   * @returns 新建的模型。不含密钥
   */
  async createEmbed(userId: string, body: CreateEmbedModelDto) {
    const row = await this.repository.createEmbed({
      userId,
      name: body.name,
      modelId: body.modelId,
      apiUrl: body.apiUrl,
      apiKey: body.apiKey ?? '',
    });
    return this.responseService.success<ModelView>(toView(row));
  }

  /** 创建当前用户的视觉模型。
   * @param userId 当前用户编号
   * @param body 模型请求体
   * @returns 新建的模型。不含密钥
   */
  async createVision(userId: string, body: CreateVisionModelDto) {
    const row = await this.repository.createVision({
      userId,
      name: body.name,
      modelId: body.modelId,
      apiUrl: body.apiUrl,
      apiKey: body.apiKey ?? '',
    });
    return this.responseService.success<ModelView>(toView(row));
  }

  /** 更新当前用户的对话模型。
   * @param userId 当前用户编号
   * @param id 模型编号
   * @param body 更新请求体
   * @returns 更新后的模型响应
   */
  async updateChat(userId: string, id: string, body: UpdateChatModelDto) {
    const patch = toPatch(body);
    if (!patch) {
      return this.responseService.error(null, '没有可更新的内容');
    }
    const row = await this.repository.updateChat(userId, id, patch);
    if (!row) {
      throw new NotFoundException('模型不存在');
    }
    return this.responseService.success<ModelView>(toView(row));
  }

  /** 更新当前用户的嵌入模型。
   * @param userId 当前用户编号
   * @param id 模型编号
   * @param body 更新请求体
   * @returns 更新后的模型响应
   */
  async updateEmbed(userId: string, id: string, body: UpdateEmbedModelDto) {
    const patch = toPatch(body);
    if (!patch) {
      return this.responseService.error(null, '没有可更新的内容');
    }
    const row = await this.repository.updateEmbed(userId, id, patch);
    if (!row) {
      throw new NotFoundException('模型不存在');
    }
    return this.responseService.success<ModelView>(toView(row));
  }

  /** 更新当前用户的视觉模型。
   * @param userId 当前用户编号
   * @param id 模型编号
   * @param body 更新请求体
   * @returns 更新后的模型响应
   */
  async updateVision(userId: string, id: string, body: UpdateVisionModelDto) {
    const patch = toPatch(body);
    if (!patch) {
      return this.responseService.error(null, '没有可更新的内容');
    }
    const row = await this.repository.updateVision(userId, id, patch);
    if (!row) {
      throw new NotFoundException('模型不存在');
    }
    return this.responseService.success<ModelView>(toView(row));
  }

  /** 删除当前用户的对话模型。
   * @param userId 当前用户编号
   * @param id 模型编号
   * @returns 删除结果响应
   */
  async removeChat(userId: string, id: string) {
    const deleted = await this.repository.deleteChat(userId, id);
    if (!deleted) {
      throw new NotFoundException('模型不存在');
    }
    return this.responseService.success<null>(null);
  }

  /** 删除当前用户的嵌入模型。
   * @param userId 当前用户编号
   * @param id 模型编号
   * @returns 删除结果响应
   */
  async removeEmbed(userId: string, id: string) {
    const deleted = await this.repository.deleteEmbed(userId, id);
    if (!deleted) {
      throw new NotFoundException('模型不存在');
    }
    return this.responseService.success<null>(null);
  }

  /** 删除当前用户的视觉模型。
   * @param userId 当前用户编号
   * @param id 模型编号
   * @returns 删除结果响应
   */
  async removeVision(userId: string, id: string) {
    const deleted = await this.repository.deleteVision(userId, id);
    if (!deleted) {
      throw new NotFoundException('模型不存在');
    }
    return this.responseService.success<null>(null);
  }

  /** 用调用方临时给出的地址发一次短对话，不写表。
   * @param body 对话模型连接信息
   * @returns 连通性测试响应
   */
  async testChat(body: TestChatModelDto) {
    try {
      await this.chat.testChat({ baseUrl: body.apiUrl, apiKey: body.apiKey, model: body.modelId });
    } catch (error) {
      return this.responseService.error(null, error instanceof Error ? error.message : '对话模型调用失败');
    }
    const data: TestModelResult = { ok: true };
    return this.responseService.success<TestModelResult>(data);
  }

  /** 用调用方临时给出的地址发一次嵌入，不写表。
   * @param body 嵌入模型连接信息
   * @returns 连通性测试响应
   */
  async testEmbed(body: TestEmbedModelDto) {
    try {
      await this.embedding.testEmbedding({ baseUrl: body.apiUrl, apiKey: body.apiKey, model: body.modelId });
    } catch (error) {
      return this.responseService.error(null, error instanceof Error ? error.message : '嵌入模型调用失败');
    }
    const data: TestModelResult = { ok: true };
    return this.responseService.success<TestModelResult>(data);
  }

  /** 用一张最小图片发一次视觉对话，不写表。
   * @param body 视觉模型连接信息
   * @returns 连通性测试响应
   */
  async testVision(body: TestVisionModelDto) {
    try {
      await this.vision.testVision({ baseUrl: body.apiUrl, apiKey: body.apiKey, model: body.modelId });
    } catch (error) {
      return this.responseService.error(null, error instanceof Error ? error.message : '视觉模型调用失败');
    }
    const data: TestModelResult = { ok: true };
    return this.responseService.success<TestModelResult>(data);
  }
}

function toPatch(body: UpdateChatModelDto | UpdateEmbedModelDto | UpdateVisionModelDto): ModelPatch | null {
  const patch: ModelPatch = {};
  if (body.name !== undefined) {
    patch.name = body.name;
  }
  if (body.modelId !== undefined) {
    patch.modelId = body.modelId;
  }
  if (body.apiUrl !== undefined) {
    patch.apiUrl = body.apiUrl;
  }
  if (body.apiKey !== undefined) {
    patch.apiKey = body.apiKey;
  }
  return Object.keys(patch).length === 0 ? null : patch;
}

type ModelRow = {
  id: string;
  name: string;
  modelId: string;
  apiUrl: string;
  createdAt: string;
  updatedAt: string;
};

function toView(row: ModelRow): ModelView {
  return {
    id: row.id,
    name: row.name,
    modelId: row.modelId,
    apiUrl: row.apiUrl,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}
