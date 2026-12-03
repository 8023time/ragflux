/**
 * 分块向量存在 t_chunk.embedding。Prisma 契约把该列声明成 Json，启动时校正为 pgvector。
 * 文档入库的替换和检索都走这里，避免向量和文档状态写在两个互不相干的事务里。
 */
import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Pool, type PoolClient } from 'pg';
import type { ChunkPosition } from '@ragflux/shared/chunk';
import type { AppConfig } from '@libs/shared/config';

export type VectorSearchHit = {
  chunkId: string;
  documentId: string;
  documentName: string;
  content: string;
  score: number;
  pageNumber: number;
  elementType: string;
  chunkIndex: number;
};

const INSERT_BATCH = 25;

export type ParsedChunkWrite = {
  id: string;
  chunkIndex: number;
  content: string;
  tokenNum: number;
  imageKey: string;
  elementType: string;
  pageNumber: number;
  positions: ChunkPosition[];
  vector: number[];
};

export type ParsedDocumentWrite = {
  documentId: string;
  parseVersion: number;
  datasetId: string;
  modelKey: string;
  parserName: string;
  chunks: ParsedChunkWrite[];
};

@Injectable()
export class VectorStoreService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(VectorStoreService.name);
  private readonly pool: Pool;

  constructor(config: ConfigService<AppConfig>) {
    const database = config.getOrThrow('database');
    this.pool = new Pool({
      host: database.host,
      port: database.port,
      user: database.user,
      password: database.password,
      database: database.database,
    });
  }

  async onModuleInit() {
    await this.pool.query('CREATE EXTENSION IF NOT EXISTS vector');
    await this.pool.query(`
      ALTER TABLE t_chunk
        ADD COLUMN IF NOT EXISTS embedding vector,
        ADD COLUMN IF NOT EXISTS embedding_model TEXT,
        ADD COLUMN IF NOT EXISTS embedding_dimensions INTEGER
    `);
    await this.pool.query(`
      DO $$
      BEGIN
        IF EXISTS (
          SELECT 1
          FROM information_schema.columns
          WHERE table_schema = 'public'
            AND table_name = 't_chunk'
            AND column_name = 'embedding'
            AND udt_name <> 'vector'
        ) THEN
          ALTER TABLE t_chunk
            ALTER COLUMN embedding TYPE vector
            USING NULL::vector;
        END IF;
      END $$;
    `);
    await this.pool.query(
      'CREATE INDEX IF NOT EXISTS t_chunk_dataset_model_embedding_idx ON t_chunk (dataset_id, embedding_model)',
    );
    await this.pool.query('CREATE EXTENSION IF NOT EXISTS pg_trgm');
    await this.pool.query(
      'CREATE INDEX IF NOT EXISTS t_chunk_content_trgm_idx ON t_chunk USING gin (content gin_trgm_ops)',
    );
    this.logger.log('pgvector schema is ready');
  }

  async onModuleDestroy() {
    await this.pool.end();
  }

  /**
   * 在一个事务里替换分块并写入向量，同时把这一版解析标为完成。
   * 提交前检索仍看到上一版；取消、版本变化或已经完成时不改数据。
   */
  async commitParsedDocument(input: ParsedDocumentWrite): Promise<'committed' | 'cancelled' | 'stale'> {
    if (input.chunks.length === 0) {
      throw new Error('没有解析出内容');
    }
    const dimensions = input.chunks[0].vector.length;
    if (input.chunks.some((chunk) => chunk.vector.length !== dimensions)) {
      throw new Error('嵌入模型返回结果不完整');
    }
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      const current = await client.query<{ status: string; parseVersion: number }>(
        `SELECT status, parse_version AS "parseVersion"
         FROM t_document
         WHERE id = $1
         FOR UPDATE`,
        [input.documentId],
      );
      const row = current.rows[0];
      if (!row || Number(row.parseVersion) !== input.parseVersion) {
        await client.query('ROLLBACK');
        return 'stale';
      }
      if (row.status === 'cancelling' || row.status === 'cancelled') {
        await client.query('ROLLBACK');
        return 'cancelled';
      }
      if (row.status === 'done' || row.status === 'failed') {
        await client.query('ROLLBACK');
        return 'stale';
      }
      await client.query('DELETE FROM t_chunk WHERE document_id = $1', [input.documentId]);
      for (let index = 0; index < input.chunks.length; index += INSERT_BATCH) {
        await insertChunkBatch(client, input, input.chunks.slice(index, index + INSERT_BATCH));
      }
      const updated = await client.query(
        `UPDATE t_document
         SET status = 'done', progress = 100, last_error = NULL, parse_error = NULL, updated_at = NOW()
         WHERE id = $1 AND parse_version = $2`,
        [input.documentId, input.parseVersion],
      );
      if (updated.rowCount !== 1) {
        await client.query('ROLLBACK');
        return 'stale';
      }
      await client.query('COMMIT');
      return 'committed';
    } catch (error) {
      await client.query('ROLLBACK').catch(() => undefined);
      throw error;
    } finally {
      client.release();
    }
  }

  async search(datasetId: string, modelKey: string, queryVector: number[], topK: number) {
    const result = await this.pool.query(
      `SELECT c.id AS "chunkId", c.document_id AS "documentId", d.name AS "documentName", c.content,
             c.page_number AS "pageNumber", c.element_type AS "elementType", c.chunk_index AS "chunkIndex",
             1 - (c.embedding <=> $1::vector) AS score
      FROM t_chunk c
      INNER JOIN t_document d ON d.id = c.document_id
      WHERE c.dataset_id = $2
        AND c.embedding_model = $3
        AND c.embedding_dimensions = $4
        AND c.embedding IS NOT NULL
         AND c.enabled = TRUE
         AND d.enabled = TRUE
      ORDER BY c.embedding <=> $1::vector
       LIMIT $5`,
      [toVectorLiteral(queryVector), datasetId, modelKey, queryVector.length, Math.max(1, Math.min(topK, 100))],
    );
    return result.rows.map((row) => ({
      chunkId: String(row.chunkId),
      documentId: String(row.documentId),
      documentName: String(row.documentName),
      content: String(row.content),
      pageNumber: Number(row.pageNumber),
      elementType: String(row.elementType),
      chunkIndex: Number(row.chunkIndex),
      score: roundScore(Number(row.score)),
    }));
  }

  /** 按内容关键词召回。用 pg_trgm 相似度和 ILIKE 覆盖中英文字符级匹配，不依赖向量。
   * @param datasetId 知识库编号
   * @param query 关键词
   * @param topK 返回条数
   * @returns 按相似度排序的命中
   */
  async searchKeyword(datasetId: string, query: string, topK: number) {
    const threshold = 0.02;
    const result = await this.pool.query(
      `SELECT c.id AS "chunkId", c.document_id AS "documentId", d.name AS "documentName", c.content,
             c.page_number AS "pageNumber", c.element_type AS "elementType", c.chunk_index AS "chunkIndex",
             similarity(c.content, $1) AS score
      FROM t_chunk c
      INNER JOIN t_document d ON d.id = c.document_id
      WHERE c.dataset_id = $2
        AND c.enabled = TRUE
        AND d.enabled = TRUE
        AND (similarity(c.content, $1) > $4 OR c.content ILIKE '%' || $1 || '%')
      ORDER BY similarity(c.content, $1) DESC
       LIMIT $3`,
      [query, datasetId, Math.max(1, Math.min(topK, 100)), threshold],
    );
    return result.rows.map((row) => ({
      chunkId: String(row.chunkId),
      documentId: String(row.documentId),
      documentName: String(row.documentName),
      content: String(row.content),
      pageNumber: Number(row.pageNumber),
      elementType: String(row.elementType),
      chunkIndex: Number(row.chunkIndex),
      score: roundScore(Number(row.score)),
    }));
  }
}

async function insertChunkBatch(client: PoolClient, input: ParsedDocumentWrite, chunks: ParsedChunkWrite[]) {
  const params: unknown[] = [input.documentId, input.datasetId, input.parserName, input.modelKey];
  const values = chunks.map((chunk, offset) => {
    const base = 5 + offset * 10;
    params.push(
      chunk.id,
      chunk.chunkIndex,
      chunk.content,
      chunk.tokenNum,
      chunk.imageKey,
      chunk.elementType,
      chunk.pageNumber,
      JSON.stringify(chunk.positions),
      toVectorLiteral(chunk.vector),
      chunk.vector.length,
    );
    return `($${base}, $1, $2, $${base + 1}, $${base + 2}, $${base + 3}, $${base + 4}, $${base + 5}, $${base + 6}, $${base + 7}::jsonb, $3, TRUE, $${base + 8}::vector, $4, $${base + 9}, NOW(), NOW())`;
  });
  await client.query(
    `INSERT INTO t_chunk (
       id, document_id, dataset_id, chunk_index, content, token_num,
       image_key, element_type, page_number, bbox, parser_name, enabled,
       embedding, embedding_model, embedding_dimensions, created_at, updated_at
     ) VALUES ${values.join(',')}`,
    params,
  );
}

function toVectorLiteral(vector: number[]): string {
  if (vector.length === 0 || vector.length > 8192 || vector.some((value) => !Number.isFinite(value))) {
    throw new Error('嵌入向量格式不正确');
  }
  return `[${vector.join(',')}]`;
}

function roundScore(score: number): number {
  return Math.round(score * 10_000) / 10_000;
}
