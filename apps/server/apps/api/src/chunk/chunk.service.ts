/**
 * 查看和修改分块。分块必须属于当前用户的知识库，否则 404。
 */
import { Injectable, NotFoundException } from '@nestjs/common';
import type { ChunkPage, ChunkPosition, ChunkView, ListChunkRequest } from '@ragflux/shared/chunk';
import { ResponseService } from '@libs/shared/common';
import { estimateTokens } from '@libs/rag';
import { DatasetRepository } from '../dataset/dataset.repository.js';
import { DocumentRepository } from '../document/document.repository.js';
import type { BatchUpdateChunkDto } from './dto/batch-update-chunk.dto.js';
import type { UpdateChunkDto } from './dto/update-chunk.dto.js';
import { ChunkRepository } from './chunk.repository.js';

@Injectable()
export class ChunkService {
  constructor(
    private readonly chunks: ChunkRepository,
    private readonly documents: DocumentRepository,
    private readonly datasets: DatasetRepository,
    private readonly responseService: ResponseService,
  ) {}

  /** 分页列出当前用户文档的分块。
   * @param userId 当前用户编号
   * @param documentId 文档编号
   * @param query 页码与每页数量
   * @returns 当前页分块与总数
   */
  async list(userId: string, documentId: string, query: ListChunkRequest) {
    await this.ownDocument(userId, documentId, '文档不存在');
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 10;
    const [rows, total] = await Promise.all([
      this.chunks.listByDocument(documentId, page, pageSize),
      this.chunks.countByDocument(documentId),
    ]);
    return this.responseService.success<ChunkPage>({
      items: rows.map(toView),
      total: Number(total),
      page,
      pageSize,
    });
  }

  /** 批量启用或禁用当前用户文档的分块。
   * @param userId 当前用户编号
   * @param body 分块编号与启用状态
   * @returns 更新结果。分块必须全部属于当前用户的知识库，否则 404
   */
  async batchUpdate(userId: string, body: BatchUpdateChunkDto) {
    const rows = await this.chunks.findMany(body.chunkIds);
    if (rows.length === 0) {
      throw new NotFoundException('分块不存在');
    }
    const documentIds = [...new Set(rows.map((row) => row.documentId))];
    for (const documentId of documentIds) {
      await this.ownDocument(userId, documentId, '分块不存在');
    }
    await this.chunks.updateManyEnabled(body.chunkIds, body.enabled);
    return this.responseService.success<null>(null);
  }

  /** 更新当前用户分块的内容或启用状态。
   * @param userId 当前用户编号
   * @param chunkId 分块编号
   * @param body 更新请求体
   * @returns 更新后的分块响应
   */
  async update(userId: string, chunkId: string, body: UpdateChunkDto) {
    if (body.content === undefined && body.enabled === undefined) {
      return this.responseService.error(null, '没有可更新的内容');
    }
    const chunk = await this.chunks.findById(chunkId);
    if (!chunk) {
      throw new NotFoundException('分块不存在');
    }
    await this.ownDocument(userId, chunk.documentId, '分块不存在');
    const patch: { content?: string; enabled?: boolean; tokenNum?: number } = {};
    if (body.content !== undefined) {
      patch.content = body.content;
      patch.tokenNum = estimateTokens(body.content);
    }
    if (body.enabled !== undefined) {
      patch.enabled = body.enabled;
    }
    const updated = await this.chunks.update(chunkId, patch);
    if (!updated) {
      throw new NotFoundException('分块不存在');
    }
    return this.responseService.success<ChunkView>(toView(updated));
  }

  private async ownDocument(userId: string, documentId: string, message: string) {
    const document = await this.documents.findById(documentId);
    if (!document) {
      throw new NotFoundException(message);
    }
    const dataset = await this.datasets.findByUser(userId, document.datasetId);
    if (!dataset) {
      throw new NotFoundException(message);
    }
  }
}

function toView(row: {
  id: string;
  chunkIndex: number;
  content: string;
  tokenNum: number;
  elementType: string;
  pageNumber: number;
  bbox: unknown;
  enabled: boolean;
}): ChunkView {
  return {
    id: row.id,
    chunkIndex: row.chunkIndex,
    content: row.content,
    tokenNum: row.tokenNum,
    elementType: row.elementType,
    pageNumber: row.pageNumber,
    positions: readPositions(row.bbox),
    enabled: row.enabled,
  };
}

/** 把 bbox 列读成定位矩形列表。每项是 [页码, 左, 右, 上, 下]，列里可能是 jsonb 数组或字符串。
 * @param value bbox 列原始值
 * @returns 定位矩形列表
 */
function readPositions(value: unknown): ChunkPosition[] {
  let parsed: unknown = value;
  if (typeof value === 'string') {
    try {
      parsed = JSON.parse(value);
    } catch {
      return [];
    }
  }
  if (!Array.isArray(parsed)) {
    return [];
  }
  return parsed.filter(
    (item): item is ChunkPosition =>
      Array.isArray(item) && item.length === 5 && item.every((n) => typeof n === 'number' && Number.isFinite(n)),
  );
}
