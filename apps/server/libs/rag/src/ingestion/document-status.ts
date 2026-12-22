/**
 * 文档解析过程中的状态读写。状态写在 t_document.status。
 * 每个步骤开始前用 boundary 判断这一版是否还有效。
 * 取消标记和解析锁都在 Redis。版本号对不上的旧标记不会打断新的解析。
 */
import type { EmbeddingService, VisionService } from '@libs/ai';
import type { DatabaseService, VectorStoreService } from '@libs/shared/database';
import type { DocumentParseMessage } from '@libs/shared/queue';
import type { RedisService } from '@libs/shared/redis';
import type { StorageService } from '@libs/shared/storage';
import { documentCancelKey } from './document-cancel.js';

/** 流水线用到的数据库、存储、模型和 Redis。 */
export type DocumentDeps = {
  database: DatabaseService;
  vectorStore: VectorStoreService;
  storage: StorageService;
  embedding: EmbeddingService;
  vision: VisionService;
  redis: RedisService;
};

/** 判断这一版解析是否还能继续。版本对不上或已取消时结束；收到停止标记时取消。标记里是被停止的那一版，新版本不会被旧标记打断。
 * @param deps 流水线依赖
 * @param documentId 文档编号
 * @param parseVersion 解析版本
 * @returns ok 继续，cancel 改为已取消，end 直接结束
 */
export async function boundary(
  deps: DocumentDeps,
  documentId: string,
  parseVersion: number,
): Promise<'ok' | 'cancel' | 'end'> {
  const document = await loadDocument(deps, documentId);
  if (!document || document.parseVersion !== parseVersion) {
    return 'end';
  }
  if (document.status === 'cancelled') {
    return 'end';
  }
  if (document.status === 'cancelling') {
    return 'cancel';
  }
  const flag = await deps.redis.client.get(documentCancelKey(documentId));
  if (flag && Number(flag) === parseVersion) {
    return 'cancel';
  }
  return 'ok';
}

/** 把文档标为已取消，并删除这一版的停止标记。
 * @param deps 流水线依赖
 * @param documentId 文档编号
 * @param parseVersion 解析版本
 */
export async function markCancelled(deps: DocumentDeps, documentId: string, parseVersion: number) {
  await patchDocument(deps, documentId, parseVersion, { status: 'cancelled' });
  await deps.redis.client.del(documentCancelKey(documentId));
}

/** 把文档标为失败。已完成、已取消或版本对不上时不覆盖。正在取消则改为已取消。
 * @param deps 流水线依赖
 * @param message 解析消息
 * @param reason 失败原因，最多保留 500 字
 */
export async function markFailed(deps: DocumentDeps, message: DocumentParseMessage, reason: string) {
  const document = await loadDocument(deps, message.documentId);
  if (!document || document.parseVersion !== message.parseVersion) {
    return;
  }
  if (document.status === 'cancelled' || document.status === 'cancelling') {
    await markCancelled(deps, message.documentId, message.parseVersion);
    return;
  }
  if (document.status === 'done') {
    return;
  }
  const text = reason.slice(0, 500);
  await patchDocument(deps, message.documentId, message.parseVersion, {
    status: 'failed',
    lastError: text,
    parseError: text,
  });
}

type DocumentRow = {
  id: string;
  datasetId: string;
  name: string;
  r2Key: string;
  sizeBytes: number | bigint;
  status: string;
  progress: number;
  parseVersion: number;
  attemptCount: number;
};

type DatasetRow = {
  id: string;
  userId: string;
  chunkStrategy: string;
  embedModel: string;
  embedModelId: string | null;
  visionModel: string;
  visionModelId: string;
};

/** 读取文档行。
 * @param deps 流水线依赖
 * @param documentId 文档编号
 * @returns 文档，不存在时返回 null
 */
export async function loadDocument(deps: DocumentDeps, documentId: string): Promise<DocumentRow | null> {
  const row = await deps.database.client.orm.public.Document.where((row) => row.id.eq(documentId)).first();
  return row;
}

/** 读取文档及其所属知识库。任一缺失时返回 null。
 * @param deps 流水线依赖
 * @param documentId 文档编号
 * @returns 文档和知识库
 */
export async function loadOwned(
  deps: DocumentDeps,
  documentId: string,
): Promise<{ document: DocumentRow; dataset: DatasetRow } | null> {
  const document = await loadDocument(deps, documentId);
  if (!document) {
    return null;
  }
  const dataset = await deps.database.client.orm.public.Dataset.where((row) => row.id.eq(document.datasetId)).first();
  if (!dataset) {
    return null;
  }
  return { document, dataset };
}

const PARSE_LOCK_TTL_SECONDS = 60;
const REFRESH_LOCK = `if redis.call('get', KEYS[1]) == ARGV[1] then return redis.call('expire', KEYS[1], ARGV[2]) else return 0 end`;
const RELEASE_LOCK = `if redis.call('get', KEYS[1]) == ARGV[1] then return redis.call('del', KEYS[1]) else return 0 end`;

/** 解析锁的 Redis 键。
 * @param documentId 文档编号
 * @returns 锁键
 */
function parseLockKey(documentId: string): string {
  return `document:parse:lock:${documentId}`;
}

/** 同一文档同时只允许一个 Worker 往下走。抢不到锁时由队列延后重试。
 * @param deps 流水线依赖
 * @param documentId 文档编号
 * @param token 本次解析的锁令牌
 * @returns 抢到锁时为 true
 */
export async function acquireParseLock(deps: DocumentDeps, documentId: string, token: string): Promise<boolean> {
  const result = await deps.redis.client.set(parseLockKey(documentId), token, 'EX', PARSE_LOCK_TTL_SECONDS, 'NX');
  return result === 'OK';
}

/** 长步骤期间续期。锁已经不属于这次解析时返回 false。
 * @param deps 流水线依赖
 * @param documentId 文档编号
 * @param token 本次解析的锁令牌
 * @returns 续期成功时为 true
 */
export async function refreshParseLock(deps: DocumentDeps, documentId: string, token: string): Promise<boolean> {
  const result = await deps.redis.client.eval(
    REFRESH_LOCK,
    1,
    parseLockKey(documentId),
    token,
    String(PARSE_LOCK_TTL_SECONDS),
  );
  return Number(result) === 1;
}

/** 释放解析锁。令牌不匹配时不删除别人的锁。
 * @param deps 流水线依赖
 * @param documentId 文档编号
 * @param token 本次解析的锁令牌
 */
export async function releaseParseLock(deps: DocumentDeps, documentId: string, token: string): Promise<void> {
  await deps.redis.client.eval(RELEASE_LOCK, 1, parseLockKey(documentId), token);
}

/** 按文档编号和解析版本更新状态。版本对不上时不写入。
 * @param deps 流水线依赖
 * @param documentId 文档编号
 * @param parseVersion 解析版本
 * @param patch 要写入的字段
 * @returns 实际更新到一行时为 true
 */
export async function patchDocument(
  deps: DocumentDeps,
  documentId: string,
  parseVersion: number,
  patch: {
    status?: string;
    progress?: number;
    attemptCount?: number;
    lastAttemptAt?: string;
    lastError?: string | null;
    parseError?: string | null;
  },
) {
  const updated = await deps.database.client.orm.public.Document.where((row) => row.id.eq(documentId))
    .where((row) => row.parseVersion.eq(parseVersion))
    .update(patch);
  return firstRow(updated) != null;
}

/** 取出更新结果的第一行。
 * @param value 单行、多行或空
 * @returns 第一行，没有时返回 null
 */
function firstRow<T>(value: T | T[] | null | undefined): T | null {
  if (Array.isArray(value)) {
    return value[0] ?? null;
  }
  return value ?? null;
}
