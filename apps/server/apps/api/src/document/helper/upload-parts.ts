import { MAX_PART_COUNT, MAX_UPLOAD_BYTES, PART_SIZE_BYTES } from './constants.js';

/** 按文件大小计算分片数量。空文件不合法。
 * @param sizeBytes 文件大小
 * @param partSize 分片大小
 * @returns 分片数
 */
export function partCountForSize(sizeBytes: number, partSize: number = PART_SIZE_BYTES): number {
  if (!Number.isInteger(sizeBytes) || sizeBytes < 1 || sizeBytes > MAX_UPLOAD_BYTES) {
    throw new Error('文件大小不正确');
  }
  if (!Number.isInteger(partSize) || partSize < 5 * 1024 * 1024) {
    throw new Error('分片大小不正确');
  }
  const count = Math.ceil(sizeBytes / partSize);
  if (count > MAX_PART_COUNT) {
    throw new Error('分片数量过多');
  }
  return count;
}

/** 计算某个分片的字节区间。partNumber 从 1 开始。
 * @param sizeBytes 文件大小
 * @param partNumber 分片序号
 * @param partSize 分片大小
 * @returns 起止偏移，end 不含
 */
export function partByteRange(
  sizeBytes: number,
  partNumber: number,
  partSize: number = PART_SIZE_BYTES,
): { start: number; end: number } {
  const count = partCountForSize(sizeBytes, partSize);
  if (!Number.isInteger(partNumber) || partNumber < 1 || partNumber > count) {
    throw new Error('分片序号不正确');
  }
  const start = (partNumber - 1) * partSize;
  return { start, end: Math.min(sizeBytes, start + partSize) };
}

/** 去掉 etag 两侧引号后再比较。对象存储返回值可能带引号。
 * @param etag 原始 etag
 * @returns 不带引号的 etag
 */
export function normalizeEtag(etag: string): string {
  return etag.trim().replaceAll('"', '');
}

/** 合并前校验分片是否覆盖全部序号。
 * @param partCount 期望分片数
 * @param parts 调用方提交的分片
 * @returns 是否齐全且无重复
 */
export function hasCompleteParts(partCount: number, parts: Array<{ partNumber: number; etag: string }>): boolean {
  if (parts.length !== partCount) {
    return false;
  }
  const seen = new Set<number>();
  for (const part of parts) {
    if (!Number.isInteger(part.partNumber) || part.partNumber < 1 || part.partNumber > partCount) {
      return false;
    }
    if (!normalizeEtag(part.etag)) {
      return false;
    }
    if (seen.has(part.partNumber)) {
      return false;
    }
    seen.add(part.partNumber);
  }
  return seen.size === partCount;
}
