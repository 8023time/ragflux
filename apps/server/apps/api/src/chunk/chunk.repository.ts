/**
 * 读写 t_chunk。只更新内容和启停，不重新切分。
 */
import { Injectable } from '@nestjs/common';
import { DatabaseService } from '@libs/shared/database';

@Injectable()
export class ChunkRepository {
  constructor(private readonly database: DatabaseService) {}

  /** 分页查询文档的分块。不读取向量、坐标和对象键。
   * @param documentId 文档编号
   * @param page 页码，从 1 开始
   * @param pageSize 每页数量
   * @returns 按分块顺序排列的当前页分块
   */
  listByDocument(documentId: string, page: number, pageSize: number) {
    return this.database.client.orm.public.Chunk.where((row) => row.documentId.eq(documentId))
      .orderBy((row) => row.chunkIndex.asc())
      .offset((page - 1) * pageSize)
      .limit(pageSize)
      .select('id', 'chunkIndex', 'content', 'tokenNum', 'elementType', 'pageNumber', 'bbox', 'enabled')
      .all();
  }

  /** 统计文档的分块总数。
   * @param documentId 文档编号
   * @returns 分块总数
   */
  async countByDocument(documentId: string) {
    const result = await this.database.client.orm.public.Chunk.where((row) => row.documentId.eq(documentId)).aggregate(
      (agg) => ({ total: agg.count() }),
    );
    return result.total;
  }

  /** 按分块编号批量查询分块归属。只用于确认归属。
   * @param chunkIds 分块编号列表
   * @returns 分块编号与所属文档
   */
  findMany(chunkIds: string[]) {
    return this.database.client.orm.public.Chunk.where((row) => row.id.in(chunkIds))
      .select('id', 'documentId')
      .all();
  }

  /** 批量更新分块启用状态。
   * @param chunkIds 分块编号列表
   * @param enabled 是否启用
   * @returns 更新完成的 Promise
   */
  async updateManyEnabled(chunkIds: string[], enabled: boolean) {
    await this.database.client.orm.public.Chunk.where((row) => row.id.in(chunkIds)).update({ enabled });
  }

  /** 按分块编号查询分块归属。只读取编号和所属文档，用于确认归属。
   * @param chunkId 分块编号
   * @returns 分块编号与所属文档，不存在时返回 null
   */
  findById(chunkId: string) {
    return this.database.client.orm.public.Chunk.where((row) => row.id.eq(chunkId))
      .select('id', 'documentId')
      .first();
  }

  /** 更新分块内容、启用状态或 token 数，并只返回列表视图需要的列。
   * @param chunkId 分块编号
   * @param patch 要写入的字段
   * @returns 更新后的分块视图字段，不存在时返回 null
   */
  async update(chunkId: string, patch: { content?: string; enabled?: boolean; tokenNum?: number }) {
    const updated = await this.database.client.orm.public.Chunk.where((row) => row.id.eq(chunkId))
      .select('id', 'chunkIndex', 'content', 'tokenNum', 'elementType', 'pageNumber', 'bbox', 'enabled')
      .update(patch);
    return firstRow(updated);
  }
}

function firstRow<T>(value: T | T[] | null | undefined): T | null {
  if (Array.isArray(value)) {
    return value[0] ?? null;
  }
  return value ?? null;
}
