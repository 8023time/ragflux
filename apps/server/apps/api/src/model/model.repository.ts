/**
 * 读写 t_user_model。查询和删除都带 userId，并用 kind 区分对话、嵌入和视觉模型。
 * 一种用途的接口不能改到另一种记录。
 */
import { Injectable } from '@nestjs/common';
import { createId } from '@libs/shared/common';
import { DatabaseService } from '@libs/shared/database';

const CHAT_KIND = 'chat';
const EMBED_KIND = 'embed';
const VISION_KIND = 'vision';

export type ModelPatch = {
  name?: string;
  modelId?: string;
  apiUrl?: string;
  apiKey?: string;
};

export type ModelInput = {
  userId: string;
  name: string;
  modelId: string;
  apiUrl: string;
  apiKey: string;
};

@Injectable()
export class ModelRepository {
  constructor(private readonly database: DatabaseService) {}

  /** 分页查询当前用户的对话模型。
   * @param userId 当前用户编号
   * @param page 页码，从 1 开始
   * @param pageSize 每页数量
   * @returns 当前页对话模型。不含密钥
   */
  listChat(userId: string, page: number, pageSize: number) {
    return this.list(userId, CHAT_KIND, page, pageSize);
  }

  /** 分页查询当前用户的嵌入模型。
   * @param userId 当前用户编号
   * @param page 页码，从 1 开始
   * @param pageSize 每页数量
   * @returns 当前页嵌入模型。不含密钥
   */
  listEmbed(userId: string, page: number, pageSize: number) {
    return this.list(userId, EMBED_KIND, page, pageSize);
  }

  /** 分页查询当前用户的视觉模型。
   * @param userId 当前用户编号
   * @param page 页码，从 1 开始
   * @param pageSize 每页数量
   * @returns 当前页视觉模型。不含密钥
   */
  listVision(userId: string, page: number, pageSize: number) {
    return this.list(userId, VISION_KIND, page, pageSize);
  }

  /** 统计当前用户的对话模型数量。
   * @param userId 当前用户编号
   * @returns 对话模型总数
   */
  countChat(userId: string) {
    return this.count(userId, CHAT_KIND);
  }

  /** 统计当前用户的嵌入模型数量。
   * @param userId 当前用户编号
   * @returns 嵌入模型总数
   */
  countEmbed(userId: string) {
    return this.count(userId, EMBED_KIND);
  }

  /** 统计当前用户的视觉模型数量。
   * @param userId 当前用户编号
   * @returns 视觉模型总数
   */
  countVision(userId: string) {
    return this.count(userId, VISION_KIND);
  }

  /** 读取当前用户最近添加的对话模型。问答使用这一条。
   * @param userId 当前用户编号
   * @returns 模型记录，没有时返回 null
   */
  findLatestChat(userId: string) {
    return this.table()
      .where((row) => row.userId.eq(userId))
      .where((row) => row.kind.eq(CHAT_KIND))
      .orderBy((row) => row.id.desc())
      .first();
  }

  /** 查询当前用户的对话模型。
   * @param userId 当前用户编号
   * @param id 模型编号
   * @returns 模型记录，不存在或用途不匹配时返回 null
   */
  findChat(userId: string, id: string) {
    return this.find(userId, id, CHAT_KIND);
  }

  /** 查询当前用户的嵌入模型。
   * @param userId 当前用户编号
   * @param id 模型编号
   * @returns 模型记录，不存在或用途不匹配时返回 null
   */
  findEmbed(userId: string, id: string) {
    return this.find(userId, id, EMBED_KIND);
  }

  /** 查询当前用户的视觉模型。
   * @param userId 当前用户编号
   * @param id 模型编号
   * @returns 模型记录，不存在或用途不匹配时返回 null
   */
  findVision(userId: string, id: string) {
    return this.find(userId, id, VISION_KIND);
  }

  /** 创建对话模型记录。
   * @param data 模型数据
   * @returns 新建的模型记录
   */
  createChat(data: ModelInput) {
    return this.create(CHAT_KIND, data);
  }

  /** 创建嵌入模型记录。
   * @param data 模型数据
   * @returns 新建的模型记录
   */
  createEmbed(data: ModelInput) {
    return this.create(EMBED_KIND, data);
  }

  /** 创建视觉模型记录。
   * @param data 模型数据
   * @returns 新建的模型记录
   */
  createVision(data: ModelInput) {
    return this.create(VISION_KIND, data);
  }

  /** 更新当前用户的对话模型。
   * @param userId 当前用户编号
   * @param id 模型编号
   * @param patch 要更新的字段
   * @returns 更新后的模型，不存在时返回 null
   */
  updateChat(userId: string, id: string, patch: ModelPatch) {
    return this.update(userId, id, CHAT_KIND, patch);
  }

  /** 更新当前用户的嵌入模型。
   * @param userId 当前用户编号
   * @param id 模型编号
   * @param patch 要更新的字段
   * @returns 更新后的模型，不存在时返回 null
   */
  updateEmbed(userId: string, id: string, patch: ModelPatch) {
    return this.update(userId, id, EMBED_KIND, patch);
  }

  /** 更新当前用户的视觉模型。
   * @param userId 当前用户编号
   * @param id 模型编号
   * @param patch 要更新的字段
   * @returns 更新后的模型，不存在时返回 null
   */
  updateVision(userId: string, id: string, patch: ModelPatch) {
    return this.update(userId, id, VISION_KIND, patch);
  }

  /** 删除当前用户的对话模型。
   * @param userId 当前用户编号
   * @param id 模型编号
   * @returns 是否成功删除
   */
  deleteChat(userId: string, id: string) {
    return this.remove(userId, id, CHAT_KIND);
  }

  /** 删除当前用户的嵌入模型。
   * @param userId 当前用户编号
   * @param id 模型编号
   * @returns 是否成功删除
   */
  deleteEmbed(userId: string, id: string) {
    return this.remove(userId, id, EMBED_KIND);
  }

  /** 删除当前用户的视觉模型。
   * @param userId 当前用户编号
   * @param id 模型编号
   * @returns 是否成功删除
   */
  deleteVision(userId: string, id: string) {
    return this.remove(userId, id, VISION_KIND);
  }

  /** 按用途分页列出当前用户的模型。不读取密钥。
   * @param userId 当前用户编号
   * @param kind 模型用途
   * @param page 页码，从 1 开始
   * @param pageSize 每页数量
   * @returns 当前页模型
   */
  private list(userId: string, kind: string, page: number, pageSize: number) {
    return this.table()
      .where((row) => row.userId.eq(userId))
      .where((row) => row.kind.eq(kind))
      .orderBy((row) => row.id.desc())
      .offset((page - 1) * pageSize)
      .limit(pageSize)
      .select('id', 'name', 'modelId', 'apiUrl', 'createdAt', 'updatedAt')
      .all();
  }

  /** 按用途统计当前用户的模型数量。
   * @param userId 当前用户编号
   * @param kind 模型用途
   * @returns 模型总数
   */
  private async count(userId: string, kind: string) {
    const result = await this.table()
      .where((row) => row.userId.eq(userId))
      .where((row) => row.kind.eq(kind))
      .aggregate((agg) => ({ total: agg.count() }));
    return result.total;
  }

  /** 按用途查询当前用户的一条模型。
   * @param userId 当前用户编号
   * @param id 模型编号
   * @param kind 模型用途
   * @returns 模型记录，不存在时返回 null
   */
  private find(userId: string, id: string, kind: string) {
    return this.table()
      .where((row) => row.userId.eq(userId))
      .where((row) => row.id.eq(id))
      .where((row) => row.kind.eq(kind))
      .first();
  }

  /** 写入一条指定用途的模型。
   * @param kind 模型用途
   * @param data 模型数据
   * @returns 新建的模型记录
   */
  private create(kind: string, data: ModelInput) {
    return this.table().create({ id: createId(), ...data, kind });
  }

  /** 更新指定用途的模型。用途不匹配时不改行。
   * @param userId 当前用户编号
   * @param id 模型编号
   * @param kind 模型用途
   * @param patch 要更新的字段
   * @returns 更新后的模型，不存在时返回 null
   */
  private async update(userId: string, id: string, kind: string, patch: ModelPatch) {
    const updated = await this.table()
      .where((row) => row.userId.eq(userId))
      .where((row) => row.id.eq(id))
      .where((row) => row.kind.eq(kind))
      .update(patch);
    return firstRow(updated);
  }

  /** 删除指定用途的模型。用途不匹配时不删行。
   * @param userId 当前用户编号
   * @param id 模型编号
   * @param kind 模型用途
   * @returns 是否成功删除
   */
  private async remove(userId: string, id: string, kind: string) {
    const existing = await this.find(userId, id, kind);
    if (!existing) {
      return false;
    }
    await this.table()
      .where((row) => row.id.eq(existing.id))
      .where((row) => row.kind.eq(kind))
      .delete();
    return true;
  }

  private table() {
    return this.database.client.orm.public.UserModel;
  }
}

function firstRow<T>(value: T | T[] | null | undefined): T | null {
  if (Array.isArray(value)) {
    return value[0] ?? null;
  }
  return value ?? null;
}
