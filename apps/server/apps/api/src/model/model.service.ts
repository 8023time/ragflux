/**
 * 用户登记的外部对话、嵌入和视觉模型，以及连通性测试。
 * 列表分页返回名称、模型标识、接口地址和创建、更新时间，不返回密钥。测试请求不落库。
 * 别人的模型和不存在的模型都是 404。
 */
import { Injectable, NotFoundException } from '@nestjs/common';
import type { ListModelRequest, ModelPage, ModelView, TestModelResult } from '@ragflux/shared/model';
import type { ModelEndpoint } from '@libs/ai';
import { ResponseService } from '@libs/shared/common';
import { ChatService, EmbeddingService, VisionService } from '@libs/ai';
import type { CreateModelDto } from './dto/create-model.dto.js';
import type { TestModelDto } from './dto/test-model.dto.js';
import type { UpdateModelDto } from './dto/update-model.dto.js';
import type { ModelKind } from './helper/model-kind.js';
import { ModelRepository, type ModelPatch } from './model.repository.js';

export { ModelKind } from './helper/model-kind.js';

@Injectable()
export class ModelService {
  constructor(
    private readonly repository: ModelRepository,
    private readonly responseService: ResponseService,
    private readonly chat: ChatService,
    private readonly embedding: EmbeddingService,
    private readonly vision: VisionService,
  ) {}

  /** 分页列出当前用户指定用途的模型。不含密钥。
   * @param userId 当前用户编号
   * @param kind 模型用途
   * @param query 页码与每页数量
   * @returns 当前页模型与总数
   */
  async list(userId: string, kind: ModelKind, query: ListModelRequest) {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 10;
    const [rows, total] = await Promise.all([
      this.repository.list(userId, kind, page, pageSize),
      this.repository.count(userId, kind),
    ]);
    return this.responseService.success<ModelPage>({
      items: rows.map(toView),
      total: Number(total),
      page,
      pageSize,
    });
  }

  /** 创建当前用户指定用途的模型。不含密钥。
   * @param userId 当前用户编号
   * @param kind 模型用途
   * @param body 模型请求体
   * @returns 新建的模型
   */
  async create(userId: string, kind: ModelKind, body: CreateModelDto) {
    const row = await this.repository.create(kind, {
      userId,
      name: body.name,
      modelId: body.modelId,
      apiUrl: body.apiUrl,
      apiKey: body.apiKey ?? '',
    });
    return this.responseService.success<ModelView>(toView(row));
  }

  /** 更新当前用户指定用途的模型。不含密钥。
   * - 没有可更新字段时返回业务错误
   * - 模型不存在或用途不匹配时抛出 NotFoundException
   * @param userId 当前用户编号
   * @param kind 模型用途
   * @param id 模型编号
   * @param body 更新请求体
   * @returns 更新后的模型
   */
  async update(userId: string, kind: ModelKind, id: string, body: UpdateModelDto) {
    const patch = toPatch(body);
    if (!patch) {
      return this.responseService.error(null, '没有可更新的内容');
    }
    const row = await this.repository.update(userId, id, kind, patch);
    if (!row) {
      throw new NotFoundException('模型不存在');
    }
    return this.responseService.success<ModelView>(toView(row));
  }

  /** 删除当前用户指定用途的模型。
   * - 模型不存在或用途不匹配时抛出 NotFoundException
   * @param userId 当前用户编号
   * @param kind 模型用途
   * @param id 模型编号
   * @returns null
   */
  async remove(userId: string, kind: ModelKind, id: string) {
    const deleted = await this.repository.remove(userId, id, kind);
    if (!deleted) {
      throw new NotFoundException('模型不存在');
    }
    return this.responseService.success<null>(null);
  }

  /** 用调用方临时给出的地址发一次短对话，不写表。
   * @param body 对话模型连接信息
   * @returns 连通性测试响应
   */
  async testChat(body: TestModelDto) {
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
  async testEmbed(body: TestModelDto) {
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
  async testVision(body: TestModelDto) {
    try {
      await this.vision.testVision({ baseUrl: body.apiUrl, apiKey: body.apiKey, model: body.modelId });
    } catch (error) {
      return this.responseService.error(null, error instanceof Error ? error.message : '视觉模型调用失败');
    }
    const data: TestModelResult = { ok: true };
    return this.responseService.success<TestModelResult>(data);
  }

  /** 查询当前用户的嵌入模型。不存在或用途不匹配时返回 null，不抛异常。
   * @param userId 当前用户编号
   * @param id 模型编号
   * @returns 模型记录，不存在时返回 null
   */
  findEmbed(userId: string, id: string) {
    return this.repository.findEmbed(userId, id);
  }

  /** 查询当前用户的视觉模型。不存在或用途不匹配时返回 null，不抛异常。
   * @param userId 当前用户编号
   * @param id 模型编号
   * @returns 模型记录，不存在时返回 null
   */
  findVision(userId: string, id: string) {
    return this.repository.findVision(userId, id);
  }

  /** 取出知识库绑定的嵌入模型地址。未绑定或没有密钥时返回 null，不抛异常。
   * @param userId 当前用户编号
   * @param embedModelId 知识库上的嵌入模型编号
   * @returns 模型地址，不可用时返回 null
   */
  async embedEndpoint(userId: string, embedModelId: string | null): Promise<ModelEndpoint | null> {
    if (!embedModelId) return null;
    const model = await this.repository.findEmbed(userId, embedModelId);
    if (!model?.apiKey) return null;
    return { baseUrl: model.apiUrl, apiKey: model.apiKey, model: model.modelId };
  }

  /** 取出当前用户最近添加的对话模型地址。没有可用模型时返回 null，不抛异常。
   * @param userId 当前用户编号
   * @returns 模型地址，不可用时返回 null
   */
  async latestChatEndpoint(userId: string): Promise<ModelEndpoint | null> {
    const model = await this.repository.findLatestChat(userId);
    if (!model?.apiKey) return null;
    return { baseUrl: model.apiUrl, apiKey: model.apiKey, model: model.modelId };
  }
}

function toPatch(body: UpdateModelDto): ModelPatch | null {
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
