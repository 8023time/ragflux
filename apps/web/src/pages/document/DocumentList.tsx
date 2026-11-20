import type { DocumentView } from '@ragflux/shared/document';
import {
  ActionIcon,
  Anchor,
  Badge,
  Box,
  Group,
  Modal,
  Paper,
  Progress,
  ScrollArea,
  Stack,
  Switch,
  Text,
} from '@mantine/core';
import { Dropzone } from '@mantine/dropzone';
import { Download, Eye, FileText, Layers, Play, RefreshCw, Square, Trash2, Upload } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import { ConfirmModal } from '@/components/ConfirmModal';
import { Loading } from '@/components/loading';
import message from '@/components/ui/message';
import { useGetDatasetParams } from '@/hooks/use-dataset-params';
import {
  useCreateUploadUrl,
  useDeleteDocument,
  useDocumentListCache,
  useDownloadDocument,
  useFetchDocumentList,
  useParseDocument,
  usePreviewDocument,
  useRegisterDocument,
  useStopDocument,
  useUpdateDocument,
  useUploadToStorage,
  useWatchDocumentProgress,
} from '@/hooks/use-document-request';
import { PIPELINE, STATUS_TEXT } from '@/pages/document/status';
import { Routes } from '@/routes';
import { ACCEPT_FILES, fileExtension, formatBytes, formatRelativeTime } from '@/utils/format';
import { renderMarkdown } from '@/utils/markdown';

interface DocumentPreview {
  name: string;
  url: string;
  text?: string;
  kind: 'image' | 'pdf' | 'text' | 'markdown' | 'file';
}

export function DocumentList() {
  const { datasetId } = useGetDatasetParams();
  const { data: documents, loading: documentsLoading } = useFetchDocumentList();
  const { reload } = useDocumentListCache();
  const { createUploadUrl } = useCreateUploadUrl();
  const { registerDocument } = useRegisterDocument();
  const { previewDocument } = usePreviewDocument();
  const { downloadDocument } = useDownloadDocument();
  const { stopDocument } = useStopDocument();
  const { parseDocument } = useParseDocument();
  const { updateDocument } = useUpdateDocument();
  const { deleteDocument } = useDeleteDocument();
  const { uploadToStorage } = useUploadToStorage();
  const items = documents?.data ?? [];
  useWatchDocumentProgress(items.filter((item) => PIPELINE.has(item.status)).map((item) => item.id));
  const loading = Boolean(datasetId) && documentsLoading;
  const [uploading, setUploading] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<DocumentView | null>(null);
  const [preview, setPreview] = useState<DocumentPreview | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);

  async function uploadFiles(files: File[]) {
    if (uploading || files.length === 0) return;
    setUploading(true);
    try {
      for (const file of files) {
        try {
          const issued = await createUploadUrl({
            fileName: file.name,
            sizeBytes: file.size,
          });
          if (!issued.data) continue;
          await uploadToStorage({ upload: issued.data, file });
          await registerDocument({
            fileName: file.name,
            body: {
              name: file.name,
              r2Key: issued.data.r2Key,
              sizeBytes: file.size,
            },
          });
        } catch {
          // 单个文件失败时继续下一个。拦截器或上传回调已经提示。
        }
      }
      await reload();
    } finally {
      setUploading(false);
    }
  }

  async function openPreview(doc: DocumentView) {
    setPreviewLoading(true);
    try {
      const { data: link } = await previewDocument(doc.id);
      if (!link) return;
      const ext = fileExtension(doc.name);
      if (['png', 'jpg', 'jpeg', 'webp', 'gif', 'bmp'].includes(ext)) {
        setPreview({ name: doc.name, url: link.url, kind: 'image' });
        return;
      }
      if (ext === 'pdf') {
        setPreview({ name: doc.name, url: link.url, kind: 'pdf' });
        return;
      }
      if (['txt', 'csv', 'md', 'markdown'].includes(ext)) {
        const response = await fetch(link.url);
        if (!response.ok) {
          message.error('预览失败');
          return;
        }
        setPreview({
          name: doc.name,
          url: link.url,
          text: await response.text(),
          kind: ext === 'md' || ext === 'markdown' ? 'markdown' : 'text',
        });
        return;
      }
      setPreview({ name: doc.name, url: link.url, kind: 'file' });
    } finally {
      setPreviewLoading(false);
    }
  }

  async function stop(doc: DocumentView) {
    await stopDocument(doc.id);
  }

  async function retry(doc: DocumentView) {
    await parseDocument(doc.id);
  }

  async function download(doc: DocumentView) {
    const { data: link } = await downloadDocument(doc.id);
    if (!link) return;
    window.open(link.url, '_blank', 'noopener');
  }

  async function toggleEnabled(doc: DocumentView) {
    await updateDocument({
      documentId: doc.id,
      body: { enabled: !doc.enabled },
    });
  }

  async function remove(doc: DocumentView) {
    await deleteDocument(doc.id);
  }

  return (
    <>
      <ScrollArea flex={1} px="xl" pb="xl">
        <Stack gap="md">
          <Dropzone
            onDrop={(files) => uploadFiles(files)}
            accept={ACCEPT_FILES.split(',')}
            loading={uploading}
            multiple
          >
            <Stack align="center" gap={4} py="md">
              <Upload size={28} />
              <Text size="sm">拖拽 txt / csv / md / pdf / docx / xlsx / 图片到此处，或点击上传</Text>
              <Text size="xs" c="dimmed">
                文件经预签名地址直传对象存储，登记后再解析
              </Text>
            </Stack>
          </Dropzone>

          {loading ? <Loading className="py-20" /> : null}
          {!loading && items.length === 0 ? (
            <Paper withBorder py="xl" ta="center">
              <Text c="dimmed" size="sm">
                暂无文档
              </Text>
            </Paper>
          ) : null}
          {items.map((doc) => (
            <Paper key={doc.id} withBorder p="md">
              <Group wrap="nowrap" align="flex-start">
                <FileText size={18} />
                <Stack gap={4} flex={1} miw={0}>
                  <Group gap="xs" wrap="nowrap">
                    <Text size="sm" fw={500} truncate>
                      {doc.name}
                    </Text>
                    <Badge variant="light" color="gray">
                      {STATUS_TEXT[doc.status] ?? doc.status}
                    </Badge>
                    {doc.status === 'done' && !doc.enabled ? (
                      <Badge variant="light" color="gray">
                        已停用
                      </Badge>
                    ) : null}
                  </Group>
                  <Group gap="sm">
                    <Text size="xs" c="dimmed">
                      {formatBytes(doc.sizeBytes)}
                    </Text>
                    <Text size="xs" c="dimmed">
                      {formatRelativeTime(doc.createdAt)}
                    </Text>
                    {doc.lastError ? (
                      <Text size="xs" c="red" truncate title={doc.lastError}>
                        {doc.lastError}
                      </Text>
                    ) : null}
                  </Group>
                  {PIPELINE.has(doc.status) ? <Progress value={doc.progress} size="sm" /> : null}
                </Stack>
                <Group gap={4} wrap="nowrap">
                  {PIPELINE.has(doc.status) && doc.status !== 'cancelling' ? (
                    <ActionIcon variant="subtle" color="yellow" aria-label="停止解析" onClick={() => stop(doc)}>
                      <Square size={16} />
                    </ActionIcon>
                  ) : null}
                  {doc.status === 'cancelled' || doc.status === 'failed' ? (
                    <ActionIcon
                      variant="subtle"
                      aria-label={doc.status === 'failed' ? '重试解析' : '继续解析'}
                      onClick={() => retry(doc)}
                    >
                      {doc.status === 'failed' ? <RefreshCw size={16} /> : <Play size={16} />}
                    </ActionIcon>
                  ) : null}
                  <ActionIcon variant="subtle" color="gray" aria-label="预览" onClick={() => openPreview(doc)}>
                    <Eye size={16} />
                  </ActionIcon>
                  <ActionIcon variant="subtle" color="gray" aria-label="下载" onClick={() => download(doc)}>
                    <Download size={16} />
                  </ActionIcon>
                  {doc.status === 'done' ? (
                    <ActionIcon
                      component={Link}
                      to={`${Routes.Documents}/${doc.id}${Routes.Chunks}`}
                      variant="subtle"
                      color="gray"
                      aria-label="查看分块"
                    >
                      <Layers size={16} />
                    </ActionIcon>
                  ) : null}
                  {doc.status === 'done' ? (
                    <Switch
                      checked={doc.enabled}
                      aria-label={doc.enabled ? '停用后不参与检索' : '启用后参与检索'}
                      onChange={() => toggleEnabled(doc)}
                    />
                  ) : null}
                  <ActionIcon variant="subtle" color="red" aria-label="删除" onClick={() => setPendingDelete(doc)}>
                    <Trash2 size={16} />
                  </ActionIcon>
                </Group>
              </Group>
            </Paper>
          ))}
        </Stack>
      </ScrollArea>

      <Modal
        opened={Boolean(preview) || previewLoading}
        onClose={() => setPreview(null)}
        title={preview?.name || '预览'}
        size="xl"
        centered
      >
        {previewLoading ? <Loading className="py-16" /> : null}
        {preview?.kind === 'markdown' && preview.text ? (
          <Box
            className="md-body"
            mah="70vh"
            style={{ overflowY: 'auto' }}
            dangerouslySetInnerHTML={{ __html: renderMarkdown(preview.text) }}
          />
        ) : null}
        {preview?.kind === 'text' ? (
          <Text component="pre" size="sm" mah="70vh" style={{ overflowY: 'auto', whiteSpace: 'pre-wrap' }}>
            {preview.text}
          </Text>
        ) : null}
        {preview?.kind === 'pdf' ? (
          <iframe title="PDF 预览" src={preview.url} style={{ width: '100%', height: '70vh', border: 0 }} />
        ) : null}
        {preview?.kind === 'image' ? (
          <Box mah="70vh" style={{ display: 'flex', justifyContent: 'center' }}>
            <img src={preview.url} alt={preview.name} style={{ maxHeight: '70vh', maxWidth: '100%' }} />
          </Box>
        ) : null}
        {preview?.kind === 'file' ? (
          <Stack align="center" py="xl">
            <Text c="dimmed" size="sm">
              该格式请下载后查看
            </Text>
            <Anchor href={preview.url} target="_blank" rel="noopener noreferrer">
              打开文件
            </Anchor>
          </Stack>
        ) : null}
      </Modal>

      <ConfirmModal
        open={Boolean(pendingDelete)}
        title="删除文档"
        message={pendingDelete ? `确定删除「${pendingDelete.name}」吗？相关分块与存储文件将一并删除，且不可恢复。` : ''}
        confirmText="删除"
        danger
        onCancel={() => setPendingDelete(null)}
        onConfirm={() => {
          const doc = pendingDelete;
          setPendingDelete(null);
          if (!doc) return;
          remove(doc);
        }}
      />
    </>
  );
}
