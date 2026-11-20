/**
 * 读写 t_dataset。列表只查出页面用到的列，并按知识库汇总 t_document、t_chunk 的数量。
 * 查询、更新、删除都带 userId。不存在时返回 null 或 false。
 */
import { Injectable } from '@nestjs/common';
import { createId } from '@libs/shared/common';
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

  /** 查询当前用户的知识库。
   * @param userId 当前用户编号
   * @param datasetId 知识库编号
   * @returns 知识库记录，不存在时返回 null
   */
  findByUser(userId: string, datasetId: string) {
    return this.databaseService.client.orm.public.Dataset.where((row) => row.userId.eq(userId))
      .where((row) => row.id.eq(datasetId))
      .first();
  }

  /** 分页列出当前用户的知识库，按编号倒序。只选择列表和编辑用到的列。
   * @param userId 当前用户编号
   * @param page 页码，从 1 开始
   * @param pageSize 每页数量
   * @returns 当前页知识库
   */
  listByUserId(userId: string, page: number, pageSize: number) {
    return this.databaseService.client.orm.public.Dataset.where((row) => row.userId.eq(userId))
      .orderBy((row) => row.id.desc())
      .offset((page - 1) * pageSize)
      .limit(pageSize)
      .select(
        'id',
        'name',
        'description',
        'chunkStrategy',
        'embedModel',
        'embedModelId',
        'visionModel',
        'visionModelId',
        'updatedAt',
      )
      .all();
  }

  /** 按知识库汇总文档数量。没有编号时不查库。
   * @param datasetIds 当前页知识库编号
   * @returns 知识库编号到文档数
   */
  async countDocumentsByDatasetIds(datasetIds: string[]) {
    if (datasetIds.length === 0) return new Map<string, number>();
    const rows = await this.databaseService.client.orm.public.Document.where((row) => row.datasetId.in(datasetIds))
      .groupBy('datasetId')
      .aggregate((agg) => ({ total: agg.count() }));
    return new Map(rows.map((row) => [row.datasetId, Number(row.total)]));
  }

  /** 按知识库汇总分块数量。没有编号时不查库。
   * @param datasetIds 当前页知识库编号
   * @returns 知识库编号到分块数
   */
  async countChunksByDatasetIds(datasetIds: string[]) {
    if (datasetIds.length === 0) return new Map<string, number>();
    const rows = await this.databaseService.client.orm.public.Chunk.where((row) => row.datasetId.in(datasetIds))
      .groupBy('datasetId')
      .aggregate((agg) => ({ total: agg.count() }));
    return new Map(rows.map((row) => [row.datasetId, Number(row.total)]));
  }

  /** 统计当前用户的知识库数量。
   * @param userId 当前用户编号
   * @returns 知识库总数
   */
  async countByUserId(userId: string) {
    const result = await this.databaseService.client.orm.public.Dataset.where((row) => row.userId.eq(userId)).aggregate(
      (agg) => ({ total: agg.count() }),
    );
    return result.total;
  }

  /** 创建知识库记录。
   * @param data 知识库数据
   * @returns 新建的知识库记录
   */
  create(data: {
    userId: string;
    name: string;
    description: string;
    chunkStrategy?: string;
    embedModel?: string;
    visionModel?: string;
  }) {
    return this.databaseService.client.orm.public.Dataset.create({
      id: createId(),
      userId: data.userId,
      name: data.name,
      description: data.description,
      ...(data.chunkStrategy !== undefined ? { chunkStrategy: data.chunkStrategy } : {}),
      ...(data.embedModel !== undefined ? { embedModel: data.embedModel } : {}),
      ...(data.visionModel !== undefined ? { visionModel: data.visionModel } : {}),
    });
  }

  /** 更新当前用户的知识库。
   * @param userId 当前用户编号
   * @param datasetId 知识库编号
   * @param patch 要更新的字段
   * @returns 更新后的记录，不存在时返回 null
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

  /** 删除当前用户的知识库。
   * @param userId 当前用户编号
   * @param datasetId 知识库编号
   * @returns 是否成功删除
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
