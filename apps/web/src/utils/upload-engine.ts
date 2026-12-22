import { PART_UPLOAD_CONCURRENCY, PART_UPLOAD_RETRIES } from '@/constants/upload';

export type ByteRange = {
  start: number;
  end: number;
};

/** 计算分片字节区间。partNumber 从 1 开始。 */
export function partByteRange(sizeBytes: number, partNumber: number, partSize: number): ByteRange {
  const start = (partNumber - 1) * partSize;
  return { start, end: Math.min(sizeBytes, start + partSize) };
}

/** 去掉 etag 两侧引号。 */
export function normalizeEtag(etag: string): string {
  return etag.trim().replaceAll('"', '');
}

/** 指数退避等待。attempt 从 0 开始。 */
export function retryDelayMs(attempt: number): number {
  return Math.min(4000, 400 * 2 ** attempt);
}

/** 判断错误是否由取消或暂停引起。 */
export function isAbortError(error: unknown): boolean {
  return error instanceof DOMException && error.name === 'AbortError';
}

/** 把文件切片 PUT 到预签名地址，并读出 ETag。不设置 Content-Type，避免签名不匹配。 */
export function putWithProgress(
  url: string,
  body: Blob,
  options: {
    signal?: AbortSignal;
    onProgress?: (loaded: number, total: number) => void;
  } = {},
): Promise<string> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('PUT', url);
    xhr.responseType = 'text';
    const abort = () => xhr.abort();
    if (options.signal?.aborted) {
      reject(new DOMException('已取消', 'AbortError'));
      return;
    }
    options.signal?.addEventListener('abort', abort, { once: true });
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        options.onProgress?.(event.loaded, event.total);
      }
    };
    xhr.onload = () => {
      options.signal?.removeEventListener('abort', abort);
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve(xhr.getResponseHeader('ETag') ?? xhr.getResponseHeader('etag') ?? '');
        return;
      }
      reject(new Error('文件上传失败'));
    };
    xhr.onerror = () => {
      options.signal?.removeEventListener('abort', abort);
      reject(new Error('文件上传失败'));
    };
    xhr.onabort = () => {
      options.signal?.removeEventListener('abort', abort);
      reject(new DOMException('已取消', 'AbortError'));
    };
    xhr.send(body);
  });
}

/** 带重试的 PUT。暂停或取消时立即停止。 */
export async function putWithRetry(
  url: string,
  body: Blob,
  options: {
    signal?: AbortSignal;
    onProgress?: (loaded: number, total: number) => void;
  } = {},
): Promise<string> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= PART_UPLOAD_RETRIES; attempt += 1) {
    try {
      return await putWithProgress(url, body, options);
    } catch (error) {
      if (isAbortError(error) || options.signal?.aborted) {
        throw error;
      }
      lastError = error;
      if (attempt === PART_UPLOAD_RETRIES) {
        break;
      }
      await wait(retryDelayMs(attempt), options.signal);
    }
  }
  throw lastError instanceof Error ? lastError : new Error('文件上传失败');
}

/** 按并发上限执行任务。任一失败会中止其余任务。 */
export async function runPool<T>(items: T[], concurrency: number, worker: (item: T) => Promise<void>): Promise<void> {
  const queue = [...items];
  const limit = Math.max(1, Math.min(concurrency, PART_UPLOAD_CONCURRENCY, queue.length || 1));
  const runners = Array.from({ length: Math.min(limit, queue.length) }, async () => {
    while (queue.length > 0) {
      const item = queue.shift();
      if (item === undefined) {
        return;
      }
      await worker(item);
    }
  });
  await Promise.all(runners);
}

function wait(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException('已取消', 'AbortError'));
      return;
    }
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      reject(new DOMException('已取消', 'AbortError'));
    };
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}
