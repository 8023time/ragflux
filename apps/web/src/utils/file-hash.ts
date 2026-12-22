import type { HashWorkerResponse } from '@/utils/hash-worker';

/** 在 Worker 中计算文件 SHA-256，避免阻塞界面。
 * @param file 待计算文件
 * @param onProgress 0-100 的进度回调
 * @param signal 取消信号
 * @returns 64 位十六进制哈希
 */
export function hashFileInWorker(
  file: File,
  onProgress?: (percent: number) => void,
  signal?: AbortSignal,
): Promise<string> {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL('./hash-worker.ts', import.meta.url), { type: 'module' });
    const abort = () => {
      worker.terminate();
      reject(new DOMException('已取消', 'AbortError'));
    };
    if (signal?.aborted) {
      abort();
      return;
    }
    signal?.addEventListener('abort', abort, { once: true });
    worker.onmessage = (event: MessageEvent<HashWorkerResponse>) => {
      const message = event.data;
      if (message.type === 'progress') {
        onProgress?.(message.percent);
        return;
      }
      signal?.removeEventListener('abort', abort);
      worker.terminate();
      if (message.type === 'done') {
        resolve(message.hash);
        return;
      }
      reject(new Error(message.message));
    };
    worker.onerror = () => {
      signal?.removeEventListener('abort', abort);
      worker.terminate();
      reject(new Error('文件指纹计算失败'));
    };
    worker.postMessage({ file });
  });
}
