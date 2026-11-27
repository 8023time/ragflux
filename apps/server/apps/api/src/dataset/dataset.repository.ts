/**
 * 读写当前用户的单条 t_dataset。查询、更新、删除都带 userId。不存在时返回 null 或 false。
 */
import { Injectable } from '@nestjs/common';
import { DatabaseService } from '@libs/shared/database';

export type DatasetPatch = {
  name?: string;
  description?: string;
  chunkStrategy?: string;
  embedModel?: string;
  embedModelId?: string | null;
  visionModel?: string;
  visionModelId?: string;
};

@Injectable()
export class DatasetRepository {
  constructor(private readonly databaseService: DatabaseService) {}

  /**
   * 查询当前用户的知识库
   * @param {string} userId 当前用户编号
   * @param {string} datasetId 知识库编号
   * @returns {public_Dataset | null} 知识库记录，不存在时返回 null
   */
  findByUser(userId: string, datasetId: string) {
    return this.databaseService.client.orm.public.Dataset.where((row) => row.userId.eq(userId))
      .where((row) => row.id.eq(datasetId))
      .first();
  }

  /**
   * 更新当前用户的知识库
   * @param {string} userId 当前用户编号
   * @param {string} datasetId 知识库编号
   * @param {DatasetPatch} patch 要更新的字段
   * @returns {public_Dataset | null} 更新后的记录，不存在时返回 null
   */
  async updateByUser(userId: string, datasetId: string, patch: DatasetPatch) {
    const updated = await this.databaseService.client.orm.public.Dataset.where((row) => row.userId.eq(userId))
      .where((row) => row.id.eq(datasetId))
      .update(patch);
    if (Array.isArray(updated)) {
      return updated[0] ?? null;
    }
    return updated ?? null;
  }

  /**
   * 删除当前用户的知识库
   * @param {string} userId 当前用户编号
   * @param {string} datasetId 知识库编号
   * @returns {boolean} 是否成功删除
   */
  async deleteByUser(userId: string, datasetId: string) {
    const existing = await this.databaseService.client.orm.public.Dataset.where((row) => row.userId.eq(userId))
      .where((row) => row.id.eq(datasetId))
      .first();
    if (!existing) {
      return false;
    }
    await this.databaseService.client.orm.public.Dataset.where((row) => row.id.eq(existing.id)).delete();
    return true;
  }
}
