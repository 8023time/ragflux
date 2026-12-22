/**
 * 文档解析流水线由 Worker 调用。状态写在 t_document.status。
 * 分块和向量在同一个事务里写入 t_chunk，提交后才把文档标为完成。
 * 同一文档用 Redis 锁串行。版本对不上的旧消息直接丢掉。停止标记在每个步骤开始前检查。
 */
import { randomUUID } from 'node:crypto';
import type { ChunkPosition } from '@ragflux/shared/chunk';
import { createId } from '@libs/shared/common';
import { DocumentParseBusyError, type DocumentParseMessage } from '@libs/shared/queue/document-parse.js';
import {
  acquireParseLock,
  boundary,
  loadDocument,
  loadOwned,
  markCancelled,
  markFailed,
  patchDocument,
  refreshParseLock,
  releaseParseLock,
  type DocumentDeps,
} from './document-status.js';
import { fileExtension, imageMimeType } from './file-kind.js';
import { estimateTokens, splitText } from '../chunking/split-text.js';
import { embeddingEndpoint, modelKey, visionEndpoint } from '../permission/model-endpoint.js';
import { parseFile, type ParsedBlock, type TextSegment } from './parse-file.js';

const MAX_CHUNKS = 2000;
const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
/** 解析仍整文件读入内存。上传可以更大，超过该上限的文档登记后会解析失败。 */
const MAX_PARSE_BYTES = 32 * 1024 * 1024;
const ACTIVE_ATTEMPTS = 3;
const EMBED_BATCH = 16;
const LOCK_REFRESH_MS = 20_000;

type DraftChunk = {
  content: string;
  pageNumber: number;
  elementType: 'text' | 'image';
  imageKey: string;
  positions: ChunkPosition[];
  vector?: number[];
};

type DocumentContext = {
  documentId: string;
  parseVersion: number;
  blocks: ParsedBlock[];
  chunks: DraftChunk[];
  file: Buffer | null;
  r2Key: string;
  lost: boolean;
};

/** continue 进入下一步；done 结束本版；cancel 先标记为已取消再结束。 */
type StepOutcome = 'continue' | 'done' | 'cancel';

type DocumentStep = (deps: DocumentDeps, ctx: DocumentContext) => Promise<StepOutcome>;

/** 执行文档解析流水线。锁被占用时抛出，由队列延时重试。业务失败写在文档状态上。
 * @param deps 流水线依赖
 * @param message 解析消息
 */
export async function runDocumentPipeline(deps: DocumentDeps, message: DocumentParseMessage): Promise<void> {
  const token = randomUUID();
  const locked = await acquireParseLock(deps, message.documentId, token);
  if (!locked) {
    throw new DocumentParseBusyError();
  }

  const ctx: DocumentContext = {
    documentId: message.documentId,
    parseVersion: message.parseVersion,
    blocks: [],
    chunks: [],
    file: null,
    r2Key: '',
    lost: false,
  };
  const heartbeat = setInterval(() => {
    void refreshParseLock(deps, message.documentId, token)
      .then((ok) => {
        if (!ok) {
          ctx.lost = true;
        }
      })
      .catch(() => undefined);
  }, LOCK_REFRESH_MS);

  try {
    try {
      const steps: DocumentStep[] = [prepare, parseDocument, splitChunks, describeImages, embedChunks, persistChunks];
      for (const step of steps) {
        if (ctx.lost) {
          throw new DocumentParseBusyError();
        }
        const outcome = await step(deps, ctx);
        if (outcome === 'continue') {
          continue;
        }
        if (outcome === 'cancel') {
          await markCancelled(deps, ctx.documentId, ctx.parseVersion);
        }
        return;
      }
    } catch (error) {
      if (error instanceof DocumentParseBusyError) {
        throw error;
      }
      await markFailed(deps, message, readableError(error));
    }
  } finally {
    clearInterval(heartbeat);
    await releaseParseLock(deps, message.documentId, token).catch(() => undefined);
  }
}

/** 确认这一版仍可解析，并记一次尝试。终态或重试次数用尽时结束。同一次解析崩溃重试超过上限后停止，用户再次点击解析会把 attemptCount 清零。
 * @param deps 流水线依赖
 * @param ctx 本版解析上下文
 * @returns 步骤结果
 */
async function prepare(deps: DocumentDeps, ctx: DocumentContext): Promise<StepOutcome> {
  const halted = await haltIfNeeded(deps, ctx);
  if (halted) {
    return halted;
  }
  const document = await loadDocument(deps, ctx.documentId);
  if (!document) {
    return 'done';
  }
  if (document.status === 'done' || document.status === 'cancelled' || document.status === 'failed') {
    return 'done';
  }
  if (document.status !== 'pending' && document.attemptCount >= ACTIVE_ATTEMPTS) {
    if (document.status !== 'failed') {
      await markFailed(deps, { documentId: ctx.documentId, parseVersion: ctx.parseVersion }, '解析重试次数已用尽');
    }
    return 'done';
  }
  await patchDocument(deps, ctx.documentId, ctx.parseVersion, {
    status: 'parsing',
    progress: 20,
    attemptCount: document.attemptCount + 1,
    lastAttemptAt: new Date().toISOString(),
  });
  return 'continue';
}

/** 从对象存储读取原文并解析成文本块或图片块。
 * @param deps 流水线依赖
 * @param ctx 本版解析上下文
 * @returns 步骤结果
 */
async function parseDocument(deps: DocumentDeps, ctx: DocumentContext): Promise<StepOutcome> {
  const halted = await haltIfNeeded(deps, ctx);
  if (halted) {
    return halted;
  }
  const loaded = await loadOwned(deps, ctx.documentId);
  if (!loaded) {
    return 'done';
  }
  if (!loaded.document.r2Key) {
    throw new Error('文件不存在');
  }
  if (toSizeBytes(loaded.document.sizeBytes) > MAX_PARSE_BYTES) {
    throw new Error('文件超过解析上限');
  }
  const file = await deps.storage.get(loaded.document.r2Key);
  if (file.length > MAX_PARSE_BYTES) {
    throw new Error('文件超过解析上限');
  }
  ctx.file = file;
  ctx.r2Key = loaded.document.r2Key;
  ctx.blocks = await parseFile(loaded.document.name, file);
  const hasContent = ctx.blocks.some((block) => block.elementType === 'image' || block.text.trim());
  if (!hasContent) {
    throw new Error('没有解析出内容');
  }
  return 'continue';
}

/** 按知识库策略把文本块切分。图片块先占位，描述在下一步写入。
 * @param deps 流水线依赖
 * @param ctx 本版解析上下文
 * @returns 步骤结果
 */
async function splitChunks(deps: DocumentDeps, ctx: DocumentContext): Promise<StepOutcome> {
  const halted = await haltIfNeeded(deps, ctx);
  if (halted) {
    return halted;
  }
  const loaded = await loadOwned(deps, ctx.documentId);
  if (!loaded) {
    return 'done';
  }
  await patchDocument(deps, ctx.documentId, ctx.parseVersion, { status: 'chunking', progress: 50 });
  const chunks: DraftChunk[] = [];
  for (const block of ctx.blocks) {
    if (block.elementType === 'image') {
      chunks.push({
        content: '',
        pageNumber: block.pageNumber,
        elementType: 'image',
        imageKey: ctx.r2Key,
        positions: [],
      });
      continue;
    }
    const parts = await splitText(loaded.dataset.chunkStrategy, block.text);
    for (const part of parts) {
      chunks.push({
        content: part.text,
        pageNumber: block.pageNumber,
        elementType: 'text',
        imageKey: '',
        positions: positionsForBlock(block, part.start, part.end),
      });
    }
  }
  if (chunks.length === 0) {
    throw new Error('没有解析出内容');
  }
  if (chunks.length > MAX_CHUNKS) {
    throw new Error('分块数量过多');
  }
  ctx.chunks = chunks;
  return 'continue';
}

/** 用视觉模型给图片分块写描述。没有图片时跳过。
 * @param deps 流水线依赖
 * @param ctx 本版解析上下文
 * @returns 步骤结果
 */
async function describeImages(deps: DocumentDeps, ctx: DocumentContext): Promise<StepOutcome> {
  const halted = await haltIfNeeded(deps, ctx);
  if (halted) {
    return halted;
  }
  const images = ctx.chunks.filter((chunk) => chunk.elementType === 'image');
  if (images.length === 0) {
    ctx.file = null;
    return 'continue';
  }
  await patchDocument(deps, ctx.documentId, ctx.parseVersion, { progress: 70 });
  const loaded = await loadOwned(deps, ctx.documentId);
  if (!loaded) {
    return 'done';
  }
  const endpoint = await visionEndpoint(deps, loaded.dataset);
  if (!ctx.file || ctx.file.length > MAX_IMAGE_BYTES) {
    throw new Error(ctx.file ? '图片过大' : '文件不存在');
  }
  const description = await deps.vision.describeImage(
    endpoint,
    ctx.file,
    imageMimeType(fileExtension(loaded.document.name)),
  );
  ctx.file = null;
  if (!description.trim()) {
    throw new Error('没有解析出内容');
  }
  for (const chunk of images) {
    chunk.content = description;
  }
  return 'continue';
}

/** 按批计算分块向量。结果缺行或出现空向量时失败。
 * @param deps 流水线依赖
 * @param ctx 本版解析上下文
 * @returns 步骤结果
 */
async function embedChunks(deps: DocumentDeps, ctx: DocumentContext): Promise<StepOutcome> {
  const halted = await haltIfNeeded(deps, ctx);
  if (halted) {
    return halted;
  }
  const loaded = await loadOwned(deps, ctx.documentId);
  if (!loaded) {
    return 'done';
  }
  await patchDocument(deps, ctx.documentId, ctx.parseVersion, { status: 'embedding', progress: 85 });
  const endpoint = await embeddingEndpoint(deps, loaded.dataset);
  const texts = ctx.chunks.map((chunk) => chunk.content.slice(0, 2000));
  const vectors: number[][] = [];
  for (let index = 0; index < texts.length; index += EMBED_BATCH) {
    if (ctx.lost) {
      throw new DocumentParseBusyError();
    }
    const part = await deps.embedding.embedDocuments(endpoint, texts.slice(index, index + EMBED_BATCH));
    if (part.length !== Math.min(EMBED_BATCH, texts.length - index) || part.some((vector) => vector.length === 0)) {
      throw new Error('嵌入模型返回结果不完整');
    }
    vectors.push(...part);
  }
  for (let index = 0; index < ctx.chunks.length; index += 1) {
    ctx.chunks[index].vector = vectors[index];
  }
  return 'continue';
}

/** 在同一个事务里写入分块和向量。提交时若文档已取消，则按取消结束。
 * @param deps 流水线依赖
 * @param ctx 本版解析上下文
 * @returns 步骤结果
 */
async function persistChunks(deps: DocumentDeps, ctx: DocumentContext): Promise<StepOutcome> {
  const halted = await haltIfNeeded(deps, ctx);
  if (halted) {
    return halted;
  }
  const loaded = await loadOwned(deps, ctx.documentId);
  if (!loaded) {
    return 'done';
  }
  if (ctx.chunks.some((chunk) => !chunk.vector?.length)) {
    throw new Error('嵌入模型返回结果不完整');
  }
  const endpoint = await embeddingEndpoint(deps, loaded.dataset);
  const saved = await deps.vectorStore.commitParsedDocument({
    documentId: ctx.documentId,
    parseVersion: ctx.parseVersion,
    datasetId: loaded.document.datasetId,
    modelKey: modelKey(endpoint),
    parserName: fileExtension(loaded.document.name),
    chunks: ctx.chunks.map((chunk, index) => ({
      id: createId(),
      chunkIndex: index,
      content: chunk.content,
      tokenNum: estimateTokens(chunk.content),
      imageKey: chunk.imageKey,
      elementType: chunk.elementType,
      pageNumber: chunk.pageNumber,
      positions: chunk.positions,
      vector: chunk.vector ?? [],
    })),
  });
  if (saved === 'cancelled') {
    return 'cancel';
  }
  return 'done';
}

/** 每个步骤开始前检查停止标记和版本。版本失效时结束，收到停止标记时取消。
 * @param deps 流水线依赖
 * @param ctx 本版解析上下文
 * @returns 需要停下时返回结果，可以继续时返回 null
 */
async function haltIfNeeded(
  deps: DocumentDeps,
  ctx: DocumentContext,
): Promise<Exclude<StepOutcome, 'continue'> | null> {
  const gate = await boundary(deps, ctx.documentId, ctx.parseVersion);
  if (gate === 'ok') {
    return null;
  }
  return gate === 'cancel' ? 'cancel' : 'done';
}

/** 把一个分块映射成定位矩形。PDF 用片段矩形，非 PDF 文本把字符区间映射成整条垂直带。每个矩形都带页码。
 * @param block 解析块
 * @param start 分块在块文本里的字符起点
 * @param end 分块在块文本里的字符终点
 * @returns 定位矩形列表
 */
function positionsForBlock(block: ParsedBlock, start: number, end: number): ChunkPosition[] {
  if (block.segments) {
    return positionsForSegments(block.segments, start, end, block.pageNumber);
  }
  if (block.text.length === 0 || end <= start) {
    return [];
  }
  return [[block.pageNumber, 0, 1, start / block.text.length, end / block.text.length]];
}

/** 收集与分块区间重叠的片段矩形，同一行的片段合并成一条矩形。
 * @param segments 页内片段
 * @param start 分块字符起点
 * @param end 分块字符终点
 * @param pageNumber 片段所在页码
 * @returns 合并后的定位矩形
 */
function positionsForSegments(
  segments: TextSegment[],
  start: number,
  end: number,
  pageNumber: number,
): ChunkPosition[] {
  const positions: ChunkPosition[] = [];
  for (const segment of segments) {
    if (segment.end <= start || segment.start >= end) {
      continue;
    }
    const previous = positions[positions.length - 1];
    if (previous && segment.top < previous[4] && segment.bottom > previous[3]) {
      previous[1] = Math.min(previous[1], segment.left);
      previous[2] = Math.max(previous[2], segment.right);
      previous[3] = Math.min(previous[3], segment.top);
      previous[4] = Math.max(previous[4], segment.bottom);
    } else {
      positions.push([pageNumber, segment.left, segment.right, segment.top, segment.bottom]);
    }
  }
  return positions;
}

/** 把异常收成可以写进文档状态的短句。未识别的错误不把第三方原文返回出去。
 * @param error 原始错误
 * @returns 失败原因
 */
function toSizeBytes(value: number | bigint): number {
  return typeof value === 'bigint' ? Number(value) : value;
}

function readableError(error: unknown): string {
  const text = error instanceof Error ? error.message : String(error);
  const known = text.match(
    /没有解析出内容|不支持的文件类型|知识库未绑定视觉模型|知识库未绑定嵌入模型|解析结果过多|分块数量过多|图片过大|文件不存在|文件超过解析上限|视觉模型调用失败|嵌入模型调用失败|嵌入模型返回结果不完整|嵌入向量格式不正确|对象内容为空/,
  );
  return known?.[0] ?? '文档解析失败';
}
