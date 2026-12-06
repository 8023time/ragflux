/**
 * 读写 t_user_model。查询和删除都带 userId，并用 kind 区分对话、嵌入和视觉模型。
 * 一种用途的接口不能改到另一种记录。
 */
import { Injectable } from '@nestjs/common';
import { createId } from '@libs/shared/common';
import { DatabaseService } from '@libs/shared/database';
import { ModelKind } from './helper/model-kind.js';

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

  /** 读取当前用户最近添加的对话模型。问答使用这一条。
   * @param userId 当前用户编号
   * @returns 模型记录，没有时返回 null
   */
  findLatestChat(userId: string) {
    return this.table()
      .where((row) => row.userId.eq(userId))
      .where((row) => row.kind.eq(ModelKind.Chat))
      .orderBy((row) => row.id.desc())
      .first();
  }

  /** 查询当前用户的对话模型。
   * @param userId 当前用户编号
   * @param id 模型编号
   * @returns 模型记录，不存在或用途不匹配时返回 null
   */
  findChat(userId: string, id: string) {
    return this.find(userId, id, ModelKind.Chat);
  }

  /** 查询当前用户的嵌入模型。
   * @param userId 当前用户编号
   * @param id 模型编号
   * @returns 模型记录，不存在或用途不匹配时返回 null
   */
  findEmbed(userId: string, id: string) {
    return this.find(userId, id, ModelKind.Embed);
  }

  /** 查询当前用户的视觉模型。
   * @param userId 当前用户编号
   * @param id 模型编号
   * @returns 模型记录，不存在或用途不匹配时返回 null
   */
  findVision(userId: string, id: string) {
    return this.find(userId, id, ModelKind.Vision);
  }

  /** 按用途分页列出当前用户的模型。不读取密钥，不存在时返回空列表。
   * @param userId 当前用户编号
   * @param kind 模型用途
   * @param page 页码，从 1 开始
   * @param pageSize 每页数量
   * @returns 当前页模型
   */
  list(userId: string, kind: ModelKind, page: number, pageSize: number) {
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
  async count(userId: string, kind: ModelKind) {
    const result = await this.table()
      .where((row) => row.userId.eq(userId))
      .where((row) => row.kind.eq(kind))
      .aggregate((agg) => ({ total: agg.count() }));
    return result.total;
  }

  /** 写入一条指定用途的模型。
   * @param kind 模型用途
   * @param data 模型数据
   * @returns 新建的模型记录
   */
  create(kind: ModelKind, data: ModelInput) {
    return this.table().create({ id: createId(), ...data, kind });
  }

  /** 更新指定用途的模型。用途不匹配时不改行，不存在时返回 null。
   * @param userId 当前用户编号
   * @param id 模型编号
   * @param kind 模型用途
   * @param patch 要更新的字段
   * @returns 更新后的模型，不存在时返回 null
   */
  async update(userId: string, id: string, kind: ModelKind, patch: ModelPatch) {
    const updated = await this.table()
      .where((row) => row.userId.eq(userId))
      .where((row) => row.id.eq(id))
      .where((row) => row.kind.eq(kind))
      .update(patch);
    return firstRow(updated);
  }

  /** 删除指定用途的模型。用途不匹配时不删行，不存在时返回 false。
   * @param userId 当前用户编号
   * @param id 模型编号
   * @param kind 模型用途
   * @returns 是否成功删除
   */
  async remove(userId: string, id: string, kind: ModelKind) {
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

  /** 按用途查询当前用户的一条模型。
   * @param userId 当前用户编号
   * @param id 模型编号
   * @param kind 模型用途
   * @returns 模型记录，不存在时返回 null
   */
  private find(userId: string, id: string, kind: ModelKind) {
    return this.table()
      .where((row) => row.userId.eq(userId))
      .where((row) => row.id.eq(id))
      .where((row) => row.kind.eq(kind))
      .first();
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
