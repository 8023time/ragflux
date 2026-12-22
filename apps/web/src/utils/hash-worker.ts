import { HASH_CHUNK_SIZE } from '../constants/upload';
import { Sha256 } from './sha256';

export type HashWorkerRequest = {
  file: File;
};

export type HashWorkerResponse =
  | { type: 'progress'; percent: number }
  | { type: 'done'; hash: string }
  | { type: 'error'; message: string };

self.onmessage = async (event: MessageEvent<HashWorkerRequest>) => {
  const { file } = event.data;
  try {
    const hasher = new Sha256();
    const total = Math.max(1, Math.ceil(file.size / HASH_CHUNK_SIZE));
    let lastPercent = -1;
    for (let index = 0; index < total; index += 1) {
      const start = index * HASH_CHUNK_SIZE;
      const buffer = await file.slice(start, start + HASH_CHUNK_SIZE).arrayBuffer();
      hasher.update(buffer);
      const percent = Math.round(((index + 1) / total) * 100);
      if (percent !== lastPercent) {
        lastPercent = percent;
        const message: HashWorkerResponse = { type: 'progress', percent };
        self.postMessage(message);
      }
    }
    const done: HashWorkerResponse = { type: 'done', hash: hasher.digestHex() };
    self.postMessage(done);
  } catch {
    const failed: HashWorkerResponse = { type: 'error', message: '文件指纹计算失败' };
    self.postMessage(failed);
  }
};
