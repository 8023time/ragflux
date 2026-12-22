import { useCallback, useEffect, useRef, useState } from 'react';
import message from '@/components/ui/message';
import { MAX_UPLOAD_BYTES } from '@/constants/upload';
import { useGetDatasetParams } from '@/hooks/use-dataset-params';
import {
  useAbortMultipart,
  useCheckUpload,
  useCompleteMultipart,
  useDocumentListCache,
  useRegisterDocument,
  useSignMultipartParts,
  useUploadToStorage,
} from '@/hooks/use-document-request';
import { hashFileInWorker } from '@/utils/file-hash';
import { isAbortError, partByteRange, putWithRetry, runPool } from '@/utils/upload-engine';

export type UploadTaskStatus = 'queued' | 'hashing' | 'uploading' | 'paused' | 'success' | 'failed' | 'cancelled';

export type UploadTask = {
  id: string;
  file: File;
  name: string;
  sizeBytes: number;
  status: UploadTaskStatus;
  progress: number;
  hash: string;
  r2Key: string;
  uploadId: string;
  error: string;
};

/** 管理知识库文件上传任务：哈希、秒传、分片、暂停、继续和取消。 */
export function useUploadTasks() {
  const { datasetId } = useGetDatasetParams();
  const { reload } = useDocumentListCache();
  const { checkUpload } = useCheckUpload();
  const { signMultipartParts } = useSignMultipartParts();
  const { completeMultipart } = useCompleteMultipart();
  const { abortMultipart } = useAbortMultipart();
  const { registerDocument } = useRegisterDocument();
  const { uploadToStorage } = useUploadToStorage();
  const [tasks, setTasks] = useState<UploadTask[]>([]);
  const controllers = useRef(new Map<string, AbortController>());
  const tasksRef = useRef(tasks);

  useEffect(() => {
    tasksRef.current = tasks;
  }, [tasks]);

  const patchTask = useCallback((id: string, patch: Partial<UploadTask>) => {
    setTasks((current) => current.map((task) => (task.id === id ? { ...task, ...patch } : task)));
  }, []);

  const runTask = useCallback(
    async (task: UploadTask) => {
      if (!datasetId) {
        patchTask(task.id, { status: 'failed', error: '知识库不存在' });
        return;
      }
      const controller = new AbortController();
      controllers.current.set(task.id, controller);
      try {
        patchTask(task.id, { status: 'hashing', error: '', progress: Math.max(task.progress, 1) });
        const hash =
          task.hash ||
          (await hashFileInWorker(
            task.file,
            (percent) => patchTask(task.id, { progress: Math.round(percent * 0.1) }),
            controller.signal,
          ));
        patchTask(task.id, { hash, progress: 10 });

        const checked = await checkUpload({
          datasetId,
          fileName: task.file.name,
          sizeBytes: task.file.size,
          fileHash: hash,
        });
        const plan = checked.data;
        if (!plan) {
          throw new Error(checked.msg || '上传检查失败');
        }

        let r2Key = plan.r2Key;
        if (plan.mode === 'instant') {
          patchTask(task.id, { status: 'uploading', r2Key, progress: 95 });
        } else if (plan.mode === 'put') {
          if (!plan.uploadUrl) {
            throw new Error('上传地址签发失败');
          }
          patchTask(task.id, { status: 'uploading', r2Key });
          await uploadToStorage({
            uploadUrl: plan.uploadUrl,
            body: task.file,
            signal: controller.signal,
            onProgress: (loaded, total) => {
              const ratio = total > 0 ? loaded / total : 0;
              patchTask(task.id, { progress: 10 + Math.round(ratio * 85) });
            },
          });
        } else {
          if (!plan.uploadId || !plan.partSize || !plan.partCount) {
            throw new Error('分片任务初始化失败');
          }
          patchTask(task.id, {
            status: 'uploading',
            r2Key: plan.r2Key,
            uploadId: plan.uploadId,
          });
          const uploaded = new Map((plan.uploadedParts ?? []).map((part) => [part.partNumber, part.etag]));
          const missing = Array.from({ length: plan.partCount }, (_, index) => index + 1).filter(
            (partNumber) => !uploaded.has(partNumber),
          );
          const loadedByPart = new Map<number, number>();
          for (const part of plan.uploadedParts ?? []) {
            loadedByPart.set(part.partNumber, part.sizeBytes);
          }
          const report = () => {
            const loaded = [...loadedByPart.values()].reduce((sum, value) => sum + value, 0);
            patchTask(task.id, { progress: 10 + Math.round((loaded / task.file.size) * 85) });
          };
          report();

          await runPool(missing, 3, async (partNumber) => {
            if (controller.signal.aborted) {
              throw new DOMException('已取消', 'AbortError');
            }
            const signed = await signMultipartParts({ uploadId: plan.uploadId!, partNumbers: [partNumber] });
            const target = signed.data?.parts[0];
            if (!target) {
              throw new Error(signed.msg || '分片地址签发失败');
            }
            const range = partByteRange(task.file.size, partNumber, plan.partSize!);
            const slice = task.file.slice(range.start, range.end);
            const blob = new Blob([await slice.arrayBuffer()]);
            const etag = await putWithRetry(target.uploadUrl, blob, {
              signal: controller.signal,
              onProgress: (loaded) => {
                loadedByPart.set(partNumber, loaded);
                report();
              },
            });
            if (!etag) {
              throw new Error('对象存储未返回 ETag，请检查 CORS 是否暴露 ETag');
            }
            uploaded.set(partNumber, etag);
            loadedByPart.set(partNumber, range.end - range.start);
            report();
          });

          const parts = Array.from({ length: plan.partCount }, (_, index) => {
            const partNumber = index + 1;
            return { partNumber, etag: uploaded.get(partNumber) ?? '' };
          });
          const completed = await completeMultipart({ uploadId: plan.uploadId, parts });
          if (!completed.data?.r2Key) {
            throw new Error(completed.msg || '分片合并失败');
          }
          r2Key = completed.data.r2Key;
          patchTask(task.id, { r2Key, progress: 96 });
        }

        await registerDocument({
          fileName: task.file.name,
          body: {
            name: task.file.name,
            r2Key,
            sizeBytes: task.file.size,
            fileHash: hash,
          },
        });
        patchTask(task.id, { status: 'success', progress: 100, error: '' });
      } catch (error) {
        if (isAbortError(error) || controller.signal.aborted) {
          const current = tasksRef.current.find((item) => item.id === task.id);
          if (current?.status === 'cancelled') {
            return;
          }
          patchTask(task.id, { status: 'paused' });
          return;
        }
        const text = error instanceof Error && error.message ? error.message : '文件上传失败';
        patchTask(task.id, { status: 'failed', error: text });
        message.error(`「${task.file.name}」${text}`);
      } finally {
        controllers.current.delete(task.id);
      }
    },
    [checkUpload, completeMultipart, datasetId, patchTask, registerDocument, signMultipartParts, uploadToStorage],
  );

  const enqueue = useCallback(
    (files: File[]) => {
      const next: UploadTask[] = [];
      for (const file of files) {
        if (file.size < 1) {
          message.error(`「${file.name}」是空文件`);
          continue;
        }
        if (file.size > MAX_UPLOAD_BYTES) {
          message.error(`「${file.name}」超过 5GB`);
          continue;
        }
        next.push({
          id: `${file.name}-${file.size}-${file.lastModified}-${crypto.randomUUID()}`,
          file,
          name: file.name,
          sizeBytes: file.size,
          status: 'queued',
          progress: 0,
          hash: '',
          r2Key: '',
          uploadId: '',
          error: '',
        });
      }
      if (next.length === 0) return;
      setTasks((current) => [...next, ...current]);
      void (async () => {
        for (const task of next) {
          await runTask(task);
        }
        await reload();
      })();
    },
    [reload, runTask],
  );

  const pause = useCallback((id: string) => {
    controllers.current.get(id)?.abort();
    setTasks((current) =>
      current.map((task) =>
        task.id === id && (task.status === 'hashing' || task.status === 'uploading' || task.status === 'queued')
          ? { ...task, status: 'paused' }
          : task,
      ),
    );
  }, []);

  const resume = useCallback(
    (id: string) => {
      const task = tasksRef.current.find((item) => item.id === id);
      if (!task || (task.status !== 'paused' && task.status !== 'failed')) return;
      patchTask(id, { status: 'queued', error: '' });
      void runTask({ ...task, status: 'queued', error: '' }).then(() => reload());
    },
    [patchTask, reload, runTask],
  );

  const cancel = useCallback(
    async (id: string) => {
      const task = tasksRef.current.find((item) => item.id === id);
      controllers.current.get(id)?.abort();
      patchTask(id, { status: 'cancelled' });
      if (task?.uploadId) {
        try {
          await abortMultipart({ uploadId: task.uploadId });
        } catch {
          // 取消失败时任务仍标为已取消，过期后由服务端会话失效。
        }
      }
    },
    [abortMultipart, patchTask],
  );

  const clearFinished = useCallback(() => {
    setTasks((current) => current.filter((task) => task.status !== 'success' && task.status !== 'cancelled'));
  }, []);

  return { tasks, enqueue, pause, resume, cancel, clearFinished };
}
