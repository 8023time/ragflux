/**
 * 读写 t_user_model。查询和删除都带 userId，并用 kind 区分嵌入模型和视觉模型。
 * 嵌入接口不能改到视觉记录，反过来也一样。
 */
import { Injectable } from '@nestjs/common';
import { createId } from '@libs/shared/common';
import { DatabaseService } from '@libs/shared/database';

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

  /** 查询当前用户的嵌入模型。
   * @param userId 当前用户编号
   * @returns 嵌入模型列表
   */
  listEmbed(userId: string) {
    return this.list(userId, EMBED_KIND);
  }

  /** 查询当前用户的视觉模型。
   * @param userId 当前用户编号
   * @returns 视觉模型列表
   */
  listVision(userId: string) {
    return this.list(userId, VISION_KIND);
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

  /** 按用途列出当前用户的模型。只选择编号和名称，不读取地址和密钥。
   * @param userId 当前用户编号
   * @param kind 模型用途
   * @returns 模型列表
   */
  private list(userId: string, kind: string) {
    return this.table()
      .where((row) => row.userId.eq(userId))
      .where((row) => row.kind.eq(kind))
      .orderBy((row) => row.id.desc())
      .select('id', 'name')
      .all();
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
