/**
 * 文档登记、预览、下载、删除，以及开始解析和停止。
 * 开始解析只写 t_document 和 t_outbox，不在 API 进程里解析文件。
 * 知识库或文档不属于当前用户时返回 404。
 */
import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import type {
  CheckUploadResult,
  CompleteMultipartResult,
  DocumentLink,
  DocumentProgress,
  DocumentView,
  InitMultipartResult,
  ListMultipartPartsResult,
  SignMultipartPartsResult,
  UploadUrlResponse,
  UploadedPartView,
} from '@ragflux/shared/document';
import { ResponseService } from '@libs/shared/common';
import {
  contentTypeForExtension,
  DOCUMENT_CANCEL_TTL_SECONDS,
  documentCancelKey,
  fileExtension,
  isSupportedDocument,
} from '@libs/rag';
import { RedisService } from '@libs/shared/redis';
import { StorageService, type StoredPart } from '@libs/shared/storage';
import { DatasetService } from '@app/api/dataset/dataset.service.js';
import type { AbortMultipartDto } from './dto/abort-multipart.dto.js';
import type { BatchDocumentStatusDto } from './dto/batch-document-status.dto.js';
import type { CheckUploadDto } from './dto/check-upload.dto.js';
import type { CompleteMultipartDto } from './dto/complete-multipart.dto.js';
import type { CreateUploadUrlDto } from './dto/create-upload-url.dto.js';
import type { InitMultipartDto } from './dto/init-multipart.dto.js';
import type { ListMultipartPartsDto } from './dto/list-multipart-parts.dto.js';
import type { RegisterDocumentDto } from './dto/register-document.dto.js';
import type { SignMultipartPartsDto } from './dto/sign-multipart-parts.dto.js';
import type { UpdateDocumentDto } from './dto/update-document.dto.js';
import { DocumentRepository } from './document.repository.js';
import {
  LINK_EXPIRES_SECONDS,
  MAX_PUT_BYTES,
  MULTIPART_SESSION_TTL_SECONDS,
  PART_SIZE_BYTES,
} from './helper/constants.js';
import { multipartResumeKey, multipartSessionKey, type MultipartSession } from './helper/multipart-session.js';
import { isUserObjectKey, safeFileName, userDocumentPrefix } from './helper/object-key.js';
import { hasCompleteParts, normalizeEtag, partCountForSize } from './helper/upload-parts.js';

type DocumentRow = {
  id: string;
  datasetId: string;
  name: string;
  r2Key: string;
  sizeBytes: number;
  status: string;
  progress: number;
  parseVersion: number;
  enabled: boolean;
  lastError: string | null;
  updatedAt: string;
};

@Injectable()
export class DocumentService {
  private readonly logger = new Logger(DocumentService.name);

  constructor(
    private readonly documents: DocumentRepository,
    private readonly datasets: DatasetService,
    private readonly storage: StorageService,
    private readonly redis: RedisService,
    private readonly responseService: ResponseService,
  ) {}

  /** 为当前用户签发对象存储上传地址。
   * @param userId 当前用户编号
   * @param body 上传文件信息
   * @returns 上传地址响应
   */
  async createUploadUrl(userId: string, body: CreateUploadUrlDto) {
    if (!isSupportedDocument(body.fileName)) {
      return this.responseService.error(null, '不支持的文件类型');
    }
    const key = `${userDocumentPrefix(userId)}${randomUUID()}/${safeFileName(body.fileName)}`;
    try {
      const token = await this.storage.presignPut(key, LINK_EXPIRES_SECONDS);
      const data: UploadUrlResponse = {
        r2Key: token.key,
        uploadUrl: token.uploadUrl,
        method: token.method,
      };
      return this.responseService.success<UploadUrlResponse>(data);
    } catch (error) {
      this.logger.error(`签发上传地址失败 userId=${userId}: ${errorText(error)}`);
      return this.responseService.error(null, '上传地址签发失败');
    }
  }

  /** 检查秒传、整包直传或分片续传。哈希只在当前用户的指定知识库内比对。
   * @param userId 当前用户编号
   * @param body 知识库、文件名、大小和哈希
   * @returns 上传方式与续传信息
   */
  async checkUpload(userId: string, body: CheckUploadDto) {
    const dataset = await this.datasets.findOwned(userId, body.datasetId);
    if (!dataset) {
      throw new NotFoundException('知识库不存在');
    }
    if (!isSupportedDocument(body.fileName)) {
      return this.responseService.error(null, '不支持的文件类型');
    }

    try {
      const instant = await this.tryInstantUpload(userId, body.datasetId, body.fileHash, body.sizeBytes, body.fileName);
      if (instant) {
        return this.responseService.success<CheckUploadResult>(instant);
      }

      if (body.sizeBytes <= MAX_PUT_BYTES) {
        const key = `${userDocumentPrefix(userId)}${randomUUID()}/${safeFileName(body.fileName)}`;
        const token = await this.storage.presignPut(key, LINK_EXPIRES_SECONDS);
        const data: CheckUploadResult = {
          mode: 'put',
          r2Key: token.key,
          uploadUrl: token.uploadUrl,
          method: token.method,
        };
        return this.responseService.success<CheckUploadResult>(data);
      }

      const session = await this.ensureMultipartSession(userId, body);
      const uploadedParts = await this.readUploadedParts(session);
      const data: CheckUploadResult = {
        mode: 'multipart',
        r2Key: session.r2Key,
        uploadId: session.uploadId,
        partSize: session.partSize,
        partCount: session.partCount,
        uploadedParts,
        resume: uploadedParts.length > 0,
      };
      return this.responseService.success<CheckUploadResult>(data);
    } catch (error) {
      this.logger.error(`检查上传失败 userId=${userId}: ${errorText(error)}`);
      return this.responseService.error(null, '上传检查失败');
    }
  }

  /** 初始化或复用分片上传任务。
   * @param userId 当前用户编号
   * @param body 知识库、文件名、大小和哈希
   * @returns 分片任务信息
   */
  async initMultipart(userId: string, body: InitMultipartDto) {
    const dataset = await this.datasets.findOwned(userId, body.datasetId);
    if (!dataset) {
      throw new NotFoundException('知识库不存在');
    }
    if (!isSupportedDocument(body.fileName)) {
      return this.responseService.error(null, '不支持的文件类型');
    }
    if (body.sizeBytes <= MAX_PUT_BYTES) {
      return this.responseService.error(null, '小文件请使用整包直传');
    }
    try {
      const session = await this.ensureMultipartSession(userId, body);
      const uploadedParts = await this.readUploadedParts(session);
      const data: InitMultipartResult = {
        r2Key: session.r2Key,
        uploadId: session.uploadId,
        partSize: session.partSize,
        partCount: session.partCount,
        uploadedParts,
      };
      return this.responseService.success<InitMultipartResult>(data);
    } catch (error) {
      this.logger.error(`初始化分片上传失败 userId=${userId}: ${errorText(error)}`);
      return this.responseService.error(null, '分片上传初始化失败');
    }
  }

  /** 为当前用户的分片任务签发预签名地址。
   * @param userId 当前用户编号
   * @param body 任务编号和分片序号
   * @returns 分片上传地址
   */
  async signMultipartParts(userId: string, body: SignMultipartPartsDto) {
    const session = await this.loadSession(userId, body.uploadId);
    if (!session) {
      return this.responseService.error(null, '分片任务不存在');
    }
    const unique = [...new Set(body.partNumbers)];
    if (unique.some((partNumber) => partNumber < 1 || partNumber > session.partCount)) {
      return this.responseService.error(null, '分片序号不正确');
    }
    try {
      const parts = [];
      for (const partNumber of unique) {
        const uploadUrl = await this.storage.presignPart(
          session.r2Key,
          session.uploadId,
          partNumber,
          LINK_EXPIRES_SECONDS,
        );
        parts.push({ partNumber, uploadUrl, method: 'PUT' as const });
      }
      return this.responseService.success<SignMultipartPartsResult>({ parts });
    } catch (error) {
      this.logger.error(`签发分片地址失败 userId=${userId}: ${errorText(error)}`);
      return this.responseService.error(null, '分片地址签发失败');
    }
  }

  /** 查询当前用户分片任务已上传的分片。
   * @param userId 当前用户编号
   * @param body 任务编号
   * @returns 已上传分片
   */
  async listMultipartParts(userId: string, body: ListMultipartPartsDto) {
    const session = await this.loadSession(userId, body.uploadId);
    if (!session) {
      return this.responseService.error(null, '分片任务不存在');
    }
    try {
      const parts = await this.readUploadedParts(session);
      const data: ListMultipartPartsResult = {
        uploadId: session.uploadId,
        r2Key: session.r2Key,
        parts,
      };
      return this.responseService.success<ListMultipartPartsResult>(data);
    } catch (error) {
      this.logger.error(`查询分片失败 userId=${userId}: ${errorText(error)}`);
      return this.responseService.error(null, '分片查询失败');
    }
  }

  /** 合并当前用户的分片任务。合并后仍需调用登记接口写入文档和 Outbox。
   * @param userId 当前用户编号
   * @param body 任务编号和分片 etag
   * @returns 对象键
   */
  async completeMultipart(userId: string, body: CompleteMultipartDto) {
    const session = await this.loadSession(userId, body.uploadId);
    if (!session) {
      return this.responseService.error(null, '分片任务不存在');
    }
    if (!hasCompleteParts(session.partCount, body.parts)) {
      return this.responseService.error(null, '分片不完整');
    }
    try {
      const stored = await this.storage.listParts(session.r2Key, session.uploadId);
      if (!stored || stored.length !== session.partCount) {
        return this.responseService.error(null, '分片不完整');
      }
      const storedByNumber = new Map(stored.map((part) => [part.partNumber, part]));
      for (const part of body.parts) {
        const current = storedByNumber.get(part.partNumber);
        if (!current || normalizeEtag(current.etag) !== normalizeEtag(part.etag)) {
          return this.responseService.error(null, '分片校验失败');
        }
      }
      await this.storage.completeMultipart(
        session.r2Key,
        session.uploadId,
        body.parts.map((part) => ({
          partNumber: part.partNumber,
          etag: part.etag,
          sizeBytes: storedByNumber.get(part.partNumber)?.sizeBytes ?? 0,
        })),
      );
      const size = await this.storage.head(session.r2Key);
      if (size !== session.sizeBytes) {
        return this.responseService.error(null, '文件大小校验失败');
      }
      await this.clearSession(session);
      return this.responseService.success<CompleteMultipartResult>({ r2Key: session.r2Key });
    } catch (error) {
      this.logger.error(`合并分片失败 userId=${userId}: ${errorText(error)}`);
      return this.responseService.error(null, '分片合并失败');
    }
  }

  /** 取消当前用户的分片任务并清理对象存储。
   * @param userId 当前用户编号
   * @param body 任务编号
   * @returns 取消结果
   */
  async abortMultipart(userId: string, body: AbortMultipartDto) {
    const session = await this.loadSession(userId, body.uploadId);
    if (!session) {
      return this.responseService.success<null>(null);
    }
    try {
      await this.storage.abortMultipart(session.r2Key, session.uploadId);
      await this.clearSession(session);
      return this.responseService.success<null>(null);
    } catch (error) {
      this.logger.error(`取消分片失败 userId=${userId}: ${errorText(error)}`);
      return this.responseService.error(null, '分片取消失败');
    }
  }

  /** 列出当前用户知识库中的文档。
   * @param userId 当前用户编号
   * @param datasetId 知识库编号
   * @returns 文档列表响应
   */
  async list(userId: string, datasetId: string) {
    const dataset = await this.datasets.findOwned(userId, datasetId);
    if (!dataset) {
      throw new NotFoundException('知识库不存在');
    }
    const rows = await this.documents.listByDataset(datasetId);
    const chunkCounts = await this.documents.countChunksByDocumentIds(rows.map((row) => row.id));
    return this.responseService.success<DocumentView[]>(
      rows.map((row) => toView({ ...row, sizeBytes: toSizeBytes(row.sizeBytes) }, chunkCounts.get(row.id) ?? 0)),
    );
  }

  /** 登记已上传文件并投递解析任务。
   * @param userId 当前用户编号
   * @param datasetId 知识库编号
   * @param body 文档登记请求体
   * @returns 登记后的文档响应
   */
  async register(userId: string, datasetId: string, body: RegisterDocumentDto) {
    const dataset = await this.datasets.findOwned(userId, datasetId);
    if (!dataset) {
      throw new NotFoundException('知识库不存在');
    }
    if (!isSupportedDocument(body.name) || !isUserObjectKey(userId, body.r2Key)) {
      return this.responseService.error(null, '文件信息不正确');
    }
    try {
      const size = await this.storage.head(body.r2Key);
      if (size == null) {
        return this.responseService.error(null, '文件尚未上传完成');
      }
      if (size !== body.sizeBytes) {
        return this.responseService.error(null, '文件大小校验失败');
      }
    } catch (error) {
      this.logger.error(`校验上传对象失败 userId=${userId}: ${errorText(error)}`);
      return this.responseService.error(null, '文件校验失败');
    }
    // 文件已经在对象存储。这里只登记并投递 Outbox，解析由 Worker 执行。
    const row = await this.documents.create({
      datasetId,
      name: body.name,
      r2Key: body.r2Key,
      sizeBytes: body.sizeBytes,
      fileHash: body.fileHash,
    });
    return this.responseService.success<DocumentView>(toView({ ...row, sizeBytes: toSizeBytes(row.sizeBytes) }, 0));
  }

  /** 获取当前用户文档详情。
   * @param userId 当前用户编号
   * @param documentId 文档编号
   * @returns 文档详情响应
   */
  async detail(userId: string, documentId: string) {
    const owned = await this.owned(userId, documentId);
    const chunkCount = await this.countChunks(owned.id);
    return this.responseService.success<DocumentView>(toView(owned, chunkCount));
  }

  /** 更新当前用户文档的启用状态。
   * @param userId 当前用户编号
   * @param documentId 文档编号
   * @param body 更新请求体
   * @returns 更新后的文档响应
   */
  async update(userId: string, documentId: string, body: UpdateDocumentDto) {
    const owned = await this.owned(userId, documentId);
    const row = await this.documents.updateEnabled(owned.id, body.enabled);
    if (!row) {
      throw new NotFoundException('文档不存在');
    }
    const chunkCount = await this.countChunks(row.id);
    return this.responseService.success<DocumentView>(
      toView({ ...row, sizeBytes: toSizeBytes(row.sizeBytes) }, chunkCount),
    );
  }

  /** 删除当前用户文档及其对象存储文件。
   * @param userId 当前用户编号
   * @param documentId 文档编号
   * @returns 删除结果响应
   */
  async remove(userId: string, documentId: string) {
    const owned = await this.owned(userId, documentId);
    const chunks = await this.documents.listChunkImageKeys(documentId);
    try {
      if (owned.r2Key) {
        const refs = await this.documents.countByR2Key(owned.r2Key);
        if (refs <= 1) {
          await this.storage.delete(owned.r2Key);
        }
      }
      for (const chunk of chunks) {
        if (chunk.imageKey && chunk.imageKey !== owned.r2Key) {
          await this.storage.delete(chunk.imageKey);
        }
      }
    } catch (error) {
      this.logger.error(`删除对象失败 documentId=${documentId}: ${errorText(error)}`);
      return this.responseService.error(null, '文件删除失败');
    }
    await this.documents.deleteDocument(documentId);
    return this.responseService.success<null>(null);
  }

  /** 批量返回当前用户文档解析进度。
   * @param userId 当前用户编号
   * @param body 文档编号列表
   * @returns 进度列表响应
   */
  async batchStatus(userId: string, body: BatchDocumentStatusDto) {
    const rows = await this.documents.findMany(body.documentIds);
    const datasetIds = [...new Set(rows.map((row) => row.datasetId))];
    const ownedDatasetIds = new Set<string>();
    for (const datasetId of datasetIds) {
      const dataset = await this.datasets.findOwned(userId, datasetId);
      if (dataset) {
        ownedDatasetIds.add(dataset.id);
      }
    }
    const data: DocumentProgress[] = rows.filter((row) => ownedDatasetIds.has(row.datasetId)).map(toProgress);
    return this.responseService.success<DocumentProgress[]>(data);
  }

  /** 为当前用户文档签发预览地址。
   * @param userId 当前用户编号
   * @param documentId 文档编号
   * @returns 预览链接响应
   */
  async preview(userId: string, documentId: string) {
    const owned = await this.owned(userId, documentId);
    return this.responseService.success<DocumentLink>(await this.signGet(owned, false));
  }

  /** 为当前用户文档签发下载地址。
   * @param userId 当前用户编号
   * @param documentId 文档编号
   * @returns 下载链接响应
   */
  async download(userId: string, documentId: string) {
    const owned = await this.owned(userId, documentId);
    return this.responseService.success<DocumentLink>(await this.signGet(owned, true));
  }

  /** 重新提交当前用户文档的解析任务。
   * @param userId 当前用户编号
   * @param documentId 文档编号
   * @returns 提交结果。前端只看状态码后刷新列表，因此不返回版本号
   */
  async parse(userId: string, documentId: string) {
    const owned = await this.owned(userId, documentId);
    const parseVersion = await this.documents.enqueueParse(owned.id, owned.parseVersion);
    if (!parseVersion) {
      return this.responseService.error(null, '文档状态已变化，请重试');
    }
    return this.responseService.success<null>(null);
  }

  /** 获取当前用户文档解析进度。
   * @param userId 当前用户编号
   * @param documentId 文档编号
   * @returns 解析进度响应
   */
  async progress(userId: string, documentId: string) {
    const owned = await this.owned(userId, documentId);
    return this.responseService.success<DocumentProgress>(toProgress(owned));
  }

  /** 停止当前用户文档的活动解析任务。
   * @param userId 当前用户编号
   * @param documentId 文档编号
   * @returns 更新后的解析进度响应
   */
  async stop(userId: string, documentId: string) {
    const owned = await this.owned(userId, documentId);
    if (owned.status === 'cancelling') {
      await this.redis.client.set(
        documentCancelKey(documentId),
        String(owned.parseVersion),
        'EX',
        DOCUMENT_CANCEL_TTL_SECONDS,
      );
      return this.responseService.success<DocumentProgress>(toProgress({ ...owned, status: 'cancelling' }));
    }
    const active = ['pending', 'parsing', 'chunking', 'embedding'];
    if (!active.includes(owned.status)) {
      return this.responseService.error(null, '当前状态无法停止');
    }
    await this.redis.client.set(
      documentCancelKey(documentId),
      String(owned.parseVersion),
      'EX',
      DOCUMENT_CANCEL_TTL_SECONDS,
    );
    const updated = await this.documents.markCancelling(documentId, owned.parseVersion);
    if (!updated) {
      await this.redis.client.del(documentCancelKey(documentId));
      return this.responseService.error(null, '当前状态无法停止');
    }
    return this.responseService.success<DocumentProgress>(toProgress({ ...owned, status: 'cancelling' }));
  }

  /** 查询属于当前用户的文档。不存在或不属于用户时返回 null，不抛异常。
   * @param userId 当前用户编号
   * @param documentId 文档编号
   * @returns 文档记录，不存在时返回 null
   */
  async findOwned(userId: string, documentId: string) {
    const document = await this.documents.findById(documentId);
    if (!document) return null;
    const dataset = await this.datasets.findOwned(userId, document.datasetId);
    if (!dataset) return null;
    return {
      ...document,
      sizeBytes: toSizeBytes(document.sizeBytes),
    };
  }

  private async owned(userId: string, documentId: string): Promise<DocumentRow> {
    const document = await this.findOwned(userId, documentId);
    if (!document) {
      throw new NotFoundException('文档不存在');
    }
    return document;
  }

  private async countChunks(documentId: string): Promise<number> {
    const counts = await this.documents.countChunksByDocumentIds([documentId]);
    return counts.get(documentId) ?? 0;
  }

  private async signGet(document: DocumentRow, download: boolean): Promise<DocumentLink> {
    if (!document.r2Key) {
      throw new NotFoundException('文件不存在');
    }
    try {
      const url = await this.storage.presignGet(
        document.r2Key,
        download ? document.name : '',
        contentTypeForExtension(fileExtension(document.name)),
        LINK_EXPIRES_SECONDS,
      );
      return { url };
    } catch (error) {
      this.logger.error(`签发读取地址失败 documentId=${document.id}: ${errorText(error)}`);
      throw new NotFoundException('文件不存在');
    }
  }

  private async tryInstantUpload(
    userId: string,
    datasetId: string,
    fileHash: string,
    sizeBytes: number,
    fileName: string,
  ): Promise<CheckUploadResult | null> {
    const existing = await this.documents.findByDatasetHash(datasetId, fileHash, sizeBytes);
    if (!existing?.r2Key) {
      return null;
    }
    const size = await this.storage.head(existing.r2Key);
    if (size !== sizeBytes) {
      return null;
    }
    const targetKey = `${userDocumentPrefix(userId)}${randomUUID()}/${safeFileName(fileName)}`;
    await this.storage.copy(existing.r2Key, targetKey);
    return { mode: 'instant', r2Key: targetKey };
  }

  private async ensureMultipartSession(
    userId: string,
    body: { datasetId: string; fileName: string; sizeBytes: number; fileHash: string },
  ): Promise<MultipartSession> {
    const resumeKey = multipartResumeKey(userId, body.datasetId, body.fileHash);
    const existingId = await this.redis.client.get(resumeKey);
    if (existingId) {
      const existing = await this.loadSession(userId, existingId);
      if (existing && existing.sizeBytes === body.sizeBytes && existing.datasetId === body.datasetId) {
        const parts = await this.storage.listParts(existing.r2Key, existing.uploadId);
        if (parts) {
          await this.touchSession(existing);
          return existing;
        }
      }
    }

    const r2Key = `${userDocumentPrefix(userId)}${randomUUID()}/${safeFileName(body.fileName)}`;
    const uploadId = await this.storage.createMultipart(r2Key);
    const session: MultipartSession = {
      userId,
      datasetId: body.datasetId,
      r2Key,
      uploadId,
      fileHash: body.fileHash,
      fileName: body.fileName,
      sizeBytes: body.sizeBytes,
      partSize: PART_SIZE_BYTES,
      partCount: partCountForSize(body.sizeBytes, PART_SIZE_BYTES),
    };
    await this.touchSession(session);
    return session;
  }

  private async loadSession(userId: string, uploadId: string): Promise<MultipartSession | null> {
    const raw = await this.redis.client.get(multipartSessionKey(userId, uploadId));
    if (!raw) {
      return null;
    }
    try {
      const session = JSON.parse(raw) as MultipartSession;
      if (session.userId !== userId || session.uploadId !== uploadId) {
        return null;
      }
      return session;
    } catch {
      return null;
    }
  }

  private async touchSession(session: MultipartSession): Promise<void> {
    const payload = JSON.stringify(session);
    await this.redis.client.set(
      multipartSessionKey(session.userId, session.uploadId),
      payload,
      'EX',
      MULTIPART_SESSION_TTL_SECONDS,
    );
    await this.redis.client.set(
      multipartResumeKey(session.userId, session.datasetId, session.fileHash),
      session.uploadId,
      'EX',
      MULTIPART_SESSION_TTL_SECONDS,
    );
  }

  private async clearSession(session: MultipartSession): Promise<void> {
    await this.redis.client.del(multipartSessionKey(session.userId, session.uploadId));
    await this.redis.client.del(multipartResumeKey(session.userId, session.datasetId, session.fileHash));
  }

  private async readUploadedParts(session: MultipartSession): Promise<UploadedPartView[]> {
    const parts = await this.storage.listParts(session.r2Key, session.uploadId);
    if (!parts) {
      return [];
    }
    return parts
      .map((part: StoredPart) => ({
        partNumber: part.partNumber,
        etag: part.etag,
        sizeBytes: part.sizeBytes,
      }))
      .sort((left, right) => left.partNumber - right.partNumber);
  }
}

function toView(
  row: {
    id: string;
    datasetId: string;
    name: string;
    sizeBytes: number;
    status: string;
    progress: number;
    enabled: boolean;
    lastError: string | null;
    updatedAt: string;
  },
  chunkCount: number,
): DocumentView {
  return {
    id: row.id,
    datasetId: row.datasetId,
    name: row.name,
    sizeBytes: toSizeBytes(row.sizeBytes),
    status: row.status,
    progress: row.progress,
    enabled: row.enabled,
    lastError: row.lastError,
    updatedAt: row.updatedAt,
    chunkCount,
  };
}

function toProgress(row: { id: string; status: string; progress: number; lastError: string | null }): DocumentProgress {
  return {
    id: row.id,
    status: row.status,
    progress: row.progress,
    lastError: row.lastError,
  };
}

function toSizeBytes(value: number | bigint): number {
  return typeof value === 'bigint' ? Number(value) : value;
}

function errorText(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
