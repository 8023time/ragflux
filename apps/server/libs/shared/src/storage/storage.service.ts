import {
  AbortMultipartUploadCommand,
  CompleteMultipartUploadCommand,
  CopyObjectCommand,
  CreateMultipartUploadCommand,
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  ListPartsCommand,
  PutObjectCommand,
  S3Client,
  UploadPartCommand,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { AppConfig } from '@libs/shared/config';

export interface UploadToken {
  key: string;
  url: string;
  uploadUrl: string;
  method: 'PUT';
  headers: Record<string, string>;
  expiresAt: Date;
}

export interface StoredPart {
  partNumber: number;
  etag: string;
  sizeBytes: number;
}

const DEFAULT_EXPIRES_SECONDS = 300;
const MAX_EXPIRES_SECONDS = 7 * 24 * 60 * 60;

@Injectable()
export class StorageService {
  private readonly client: S3Client;
  private readonly bucketName: string;
  private readonly endpoint: string;
  private readonly publicBaseUrl: string;

  constructor(configService: ConfigService<AppConfig>) {
    const storageConfig = configService.getOrThrow('storage');
    this.endpoint = storageConfig.endpoint.replace(/\/$/, '');
    this.client = new S3Client({
      region: storageConfig.region,
      endpoint: this.endpoint,
      credentials: {
        accessKeyId: storageConfig.accessKeyId,
        secretAccessKey: storageConfig.secretAccessKey,
      },
      forcePathStyle: storageConfig.forcePathStyle,
      requestChecksumCalculation: 'WHEN_REQUIRED',
      responseChecksumValidation: 'WHEN_REQUIRED',
    });
    this.bucketName = storageConfig.bucketName;
    this.publicBaseUrl = storageConfig.publicBaseUrl.replace(/\/$/, '');
  }

  /** 服务端读取对象全文。解析原文、文本预览用。 */
  async get(key: string): Promise<Buffer> {
    const output = await this.client.send(
      new GetObjectCommand({
        Bucket: this.bucketName,
        Key: this.normalizeKey(key),
      }),
    );
    if (!output.Body) {
      throw new Error('对象内容为空');
    }
    return Buffer.from(await output.Body.transformToByteArray());
  }

  /** 服务端上传。解析流水线保存图片用。 */
  async put(key: string, data: Buffer, contentType: string): Promise<void> {
    await this.client.send(
      new PutObjectCommand({
        Bucket: this.bucketName,
        Key: this.normalizeKey(key),
        Body: data,
        ContentType: contentType || undefined,
      }),
    );
  }

  /** 删除对象。对象不存在时 S3/R2 同样返回成功。 */
  async delete(key: string): Promise<void> {
    await this.client.send(
      new DeleteObjectCommand({
        Bucket: this.bucketName,
        Key: this.normalizeKey(key),
      }),
    );
  }

  /** 读取对象大小。对象不存在时返回 null。
   * @param key 对象键
   * @returns 字节数，不存在时为 null
   */
  async head(key: string): Promise<number | null> {
    try {
      const output = await this.client.send(
        new HeadObjectCommand({
          Bucket: this.bucketName,
          Key: this.normalizeKey(key),
        }),
      );
      return output.ContentLength ?? null;
    } catch (error) {
      if (isMissing(error)) {
        return null;
      }
      throw error;
    }
  }

  /** 在同一存储桶内复制对象，供秒传生成独立对象键。
   * @param sourceKey 已存在的对象键
   * @param targetKey 新对象键
   */
  async copy(sourceKey: string, targetKey: string): Promise<void> {
    const source = this.normalizeKey(sourceKey);
    await this.client.send(
      new CopyObjectCommand({
        Bucket: this.bucketName,
        CopySource: `${this.bucketName}/${source}`,
        Key: this.normalizeKey(targetKey),
      }),
    );
  }

  /**
   * 前端直传凭证。
   * SDK 不会把 Content-Type 签进地址，浏览器再带上这个头时 R2 会返回 403。
   * 因此这里不要求调用方发送额外请求头。
   */
  async presignPut(key: string, expiresSeconds: number): Promise<UploadToken> {
    const objectKey = this.normalizeKey(key);
    const expiresIn = this.normalizeExpires(expiresSeconds);
    const uploadUrl = await getSignedUrl(
      this.client,
      new PutObjectCommand({
        Bucket: this.bucketName,
        Key: objectKey,
      }),
      { expiresIn },
    );
    return {
      key: objectKey,
      url: this.publicUrl(objectKey),
      uploadUrl,
      method: 'PUT',
      headers: {},
      expiresAt: new Date(Date.now() + expiresIn * 1000),
    };
  }

  /** 创建分片上传任务。
   * @param key 对象键
   * @returns 对象存储返回的 uploadId
   */
  async createMultipart(key: string): Promise<string> {
    const output = await this.client.send(
      new CreateMultipartUploadCommand({
        Bucket: this.bucketName,
        Key: this.normalizeKey(key),
      }),
    );
    if (!output.UploadId) {
      throw new Error('分片上传未返回编号');
    }
    return output.UploadId;
  }

  /** 为单个分片签发预签名 PUT 地址。不签 Content-Type，避免浏览器自动带头导致 403。
   * @param key 对象键
   * @param uploadId 分片任务编号
   * @param partNumber 分片序号，从 1 开始
   * @param expiresSeconds 有效期秒数
   * @returns 预签名地址
   */
  async presignPart(key: string, uploadId: string, partNumber: number, expiresSeconds: number): Promise<string> {
    return getSignedUrl(
      this.client,
      new UploadPartCommand({
        Bucket: this.bucketName,
        Key: this.normalizeKey(key),
        UploadId: uploadId,
        PartNumber: partNumber,
      }),
      { expiresIn: this.normalizeExpires(expiresSeconds) },
    );
  }

  /** 列出分片任务已经收到的分片。任务不存在时返回 null。
   * @param key 对象键
   * @param uploadId 分片任务编号
   * @returns 已上传分片，任务不存在时为 null
   */
  async listParts(key: string, uploadId: string): Promise<StoredPart[] | null> {
    try {
      const parts: StoredPart[] = [];
      let marker: string | undefined;
      do {
        const output = await this.client.send(
          new ListPartsCommand({
            Bucket: this.bucketName,
            Key: this.normalizeKey(key),
            UploadId: uploadId,
            PartNumberMarker: marker,
          }),
        );
        for (const part of output.Parts ?? []) {
          if (!part.PartNumber || !part.ETag) {
            throw new Error('分片信息不完整');
          }
          parts.push({
            partNumber: part.PartNumber,
            etag: part.ETag,
            sizeBytes: part.Size ?? 0,
          });
        }
        marker = output.IsTruncated ? output.NextPartNumberMarker : undefined;
      } while (marker);
      return parts;
    } catch (error) {
      if (isMissingUpload(error)) {
        return null;
      }
      throw error;
    }
  }

  /** 按分片序号合并。调用方保证分片齐全且 etag 正确。
   * @param key 对象键
   * @param uploadId 分片任务编号
   * @param parts 已上传分片
   */
  async completeMultipart(key: string, uploadId: string, parts: StoredPart[]): Promise<void> {
    const ordered = [...parts].sort((left, right) => left.partNumber - right.partNumber);
    await this.client.send(
      new CompleteMultipartUploadCommand({
        Bucket: this.bucketName,
        Key: this.normalizeKey(key),
        UploadId: uploadId,
        MultipartUpload: {
          Parts: ordered.map((part) => ({
            PartNumber: part.partNumber,
            ETag: part.etag,
          })),
        },
      }),
    );
  }

  /** 取消分片上传。任务已不存在时视为成功。
   * @param key 对象键
   * @param uploadId 分片任务编号
   */
  async abortMultipart(key: string, uploadId: string): Promise<void> {
    try {
      await this.client.send(
        new AbortMultipartUploadCommand({
          Bucket: this.bucketName,
          Key: this.normalizeKey(key),
          UploadId: uploadId,
        }),
      );
    } catch (error) {
      if (isMissingUpload(error) || isMissing(error)) {
        return;
      }
      throw error;
    }
  }

  /**
   * 限时读取地址。
   * filename 非空时按附件下载；contentType 非空时覆盖响应类型，供 PDF 和图片内嵌预览。
   */
  async presignGet(key: string, filename: string, contentType: string, expiresSeconds: number): Promise<string> {
    const disposition = filename.trim() ? `attachment; filename="${filename.replaceAll('"', '')}"` : undefined;
    return getSignedUrl(
      this.client,
      new GetObjectCommand({
        Bucket: this.bucketName,
        Key: this.normalizeKey(key),
        ResponseContentDisposition: disposition,
        ResponseContentType: contentType.trim() || undefined,
      }),
      { expiresIn: this.normalizeExpires(expiresSeconds) },
    );
  }

  private publicUrl(key: string): string {
    if (!this.publicBaseUrl) {
      return `${this.endpoint}/${this.bucketName}/${key}`;
    }
    return `${this.publicBaseUrl}/${key}`;
  }

  private normalizeKey(key: string): string {
    const normalized = key.trim().replace(/^\/+/, '');
    if (!normalized || normalized.split('/').includes('..')) {
      throw new Error('对象键不合法');
    }
    return normalized;
  }

  private normalizeExpires(expiresSeconds: number): number {
    if (expiresSeconds <= 0 || expiresSeconds > MAX_EXPIRES_SECONDS) {
      return DEFAULT_EXPIRES_SECONDS;
    }
    return Math.floor(expiresSeconds);
  }
}

function errorName(error: unknown): string {
  return error instanceof Error ? error.name : '';
}

function statusCode(error: unknown): number | undefined {
  if (!error || typeof error !== 'object' || !('$metadata' in error)) {
    return undefined;
  }
  const metadata = error.$metadata;
  if (!metadata || typeof metadata !== 'object' || !('httpStatusCode' in metadata)) {
    return undefined;
  }
  return typeof metadata.httpStatusCode === 'number' ? metadata.httpStatusCode : undefined;
}

function isMissing(error: unknown): boolean {
  const name = errorName(error);
  return name === 'NotFound' || name === 'NoSuchKey' || name === 'NoSuchBucket' || statusCode(error) === 404;
}

function isMissingUpload(error: unknown): boolean {
  return errorName(error) === 'NoSuchUpload';
}
