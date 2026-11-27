import type { DocumentView } from '@ragflux/shared/document';
import {
  ActionIcon,
  Anchor,
  Badge,
  Box,
  Button,
  Group,
  Modal,
  Progress,
  Stack,
  Switch,
  Text,
  TextInput,
} from '@mantine/core';
import { Dropzone } from '@mantine/dropzone';
import { Download, Eye, FileText, Play, Plus, RefreshCw, Search, Square, Trash2, Upload } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import { ConfirmModal } from '@/components/ConfirmModal';
import { RagFluxTable, type RagFluxTableColumn } from '@/components/ragFlux-table';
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
import { PIPELINE, STATUS_TEXT } from '@/pages/dataset/files/status';
import { routePaths } from '@/routes';
import { formatDate } from '@/utils/date';
import { ACCEPT_FILES, fileExtension } from '@/utils/format';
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
  const [uploadOpen, setUploadOpen] = useState(false);
  const [keyword, setKeyword] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [pendingDelete, setPendingDelete] = useState<DocumentView | null>(null);
  const [preview, setPreview] = useState<DocumentPreview | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const query = keyword.trim().toLowerCase();
  const filtered = query ? items.filter((item) => item.name.toLowerCase().includes(query)) : items;
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, pageCount);
  const pageItems = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);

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

  const columns: RagFluxTableColumn<DocumentView>[] = [
    {
      key: 'name',
      title: '名称',
      width: 360,
      cellAlign: 'left',
      render: (doc) => (
        <Group gap="xs" wrap="nowrap" maw={360}>
          <FileText size={16} className="shrink-0" />
          {doc.status === 'done' ? (
            <Anchor component={Link} to={routePaths.DocumentChunks(doc.id)} size="sm" truncate>
              {doc.name}
            </Anchor>
          ) : (
            <Text size="sm" truncate>
              {doc.name}
            </Text>
          )}
        </Group>
      ),
    },
    {
      key: 'createdAt',
      title: '上传日期',
      width: 155,
      cellAlign: 'center',
      render: (doc) => (
        <Text size="sm" c="dimmed" ta="center" style={{ whiteSpace: 'nowrap' }}>
          {formatDate(doc.createdAt)}
        </Text>
      ),
    },
    {
      key: 'enabled',
      title: '启用',
      width: 76,
      cellAlign: 'center',
      render: (doc) => (
        <Group justify="center">
          {doc.status === 'done' ? (
            <Switch
              checked={doc.enabled}
              aria-label={doc.enabled ? '停用后不参与检索' : '启用后参与检索'}
              onChange={() => toggleEnabled(doc)}
            />
          ) : (
            <Text size="sm" c="dimmed">
              —
            </Text>
          )}
        </Group>
      ),
    },
    {
      key: 'chunkCount',
      title: '分块数',
      width: 84,
      cellAlign: 'center',
      render: (doc) => (
        <Group justify="center">
          {doc.status === 'done' ? (
            <Anchor component={Link} to={routePaths.DocumentChunks(doc.id)} size="sm">
              {doc.chunkCount}
            </Anchor>
          ) : (
            <Text size="sm" c="dimmed">
              {doc.chunkCount}
            </Text>
          )}
        </Group>
      ),
    },
    {
      key: 'status',
      title: '解析',
      width: 140,
      cellAlign: 'center',
      render: (doc) => (
        <Stack gap={4} align="center">
          <Badge variant="light" color="gray" size="xs">
            {STATUS_TEXT[doc.status] ?? doc.status}
          </Badge>
          {PIPELINE.has(doc.status) && <Progress value={doc.progress} size="xs" w="100%" />}
          {doc.lastError && (
            <Text size="xs" c="red" truncate ta="center" w="100%" title={doc.lastError}>
              {doc.lastError}
            </Text>
          )}
        </Stack>
      ),
    },
    {
      key: 'actions',
      title: '动作',
      width: 152,
      cellAlign: 'center',
      render: (doc) => (
        <Group gap={4} wrap="nowrap" justify="center">
          {PIPELINE.has(doc.status) && doc.status !== 'cancelling' && (
            <ActionIcon variant="subtle" color="yellow" aria-label="停止解析" onClick={() => stop(doc)}>
              <Square size={16} />
            </ActionIcon>
          )}
          {(doc.status === 'cancelled' || doc.status === 'failed') && (
            <ActionIcon
              variant="subtle"
              aria-label={doc.status === 'failed' ? '重试解析' : '继续解析'}
              onClick={() => retry(doc)}
            >
              {doc.status === 'failed' ? <RefreshCw size={16} /> : <Play size={16} />}
            </ActionIcon>
          )}
          <ActionIcon variant="subtle" color="gray" aria-label="查看" onClick={() => openPreview(doc)}>
            <Eye size={16} />
          </ActionIcon>
          <ActionIcon variant="subtle" color="gray" aria-label="下载" onClick={() => download(doc)}>
            <Download size={16} />
          </ActionIcon>
          <ActionIcon variant="subtle" color="red" aria-label="删除" onClick={() => setPendingDelete(doc)}>
            <Trash2 size={16} />
          </ActionIcon>
        </Group>
      ),
    },
  ];

  return (
    <>
      <div className="flex min-h-0 flex-1 flex-col py-5">
        <div className="mb-4 flex shrink-0 items-center justify-between gap-4">
          <TextInput
            aria-label="搜索文件"
            placeholder="搜索文件"
            value={keyword}
            leftSection={<Search size={16} />}
            onChange={(event) => {
              setKeyword(event.currentTarget.value);
              setPage(1);
            }}
            className="w-60"
          />
          <Button variant="default" leftSection={<Plus size={18} />} onClick={() => setUploadOpen(true)}>
            上传文件
          </Button>
        </div>

        <RagFluxTable
          columns={columns}
          data={loading ? [] : pageItems}
          rowKey={(doc) => doc.id}
          loading={loading}
          emptyText={keyword.trim() ? '没有匹配的文件' : '暂无数据'}
          pagination={
            !loading && filtered.length > 0
              ? {
                  total: filtered.length,
                  page: currentPage,
                  pageSize,
                  onPageChange: setPage,
                  onPageSizeChange: (size) => {
                    setPageSize(size);
                    setPage(1);
                  },
                }
              : undefined
          }
        />
      </div>

      <Modal opened={uploadOpen} onClose={() => setUploadOpen(false)} title="上传文件" centered>
        <Dropzone onDrop={(files) => uploadFiles(files)} accept={ACCEPT_FILES.split(',')} loading={uploading} multiple>
          <Stack align="center" gap={4} py="md">
            <Upload size={28} />
            <Text size="sm">拖拽 txt / csv / md / pdf / docx / xlsx / 图片到此处，或点击上传</Text>
            <Text size="xs" c="dimmed">
              文件经预签名地址直传对象存储，登记后再解析
            </Text>
          </Stack>
        </Dropzone>
      </Modal>

      <Modal
        opened={Boolean(preview) || previewLoading}
        onClose={() => setPreview(null)}
        title={preview?.name || '预览'}
        size="xl"
        centered
      >
        {previewLoading && <Loading className="py-16" />}
        {preview?.kind === 'markdown' && preview.text && (
          <Box
            className="md-body"
            mah="70vh"
            style={{ overflowY: 'auto' }}
            dangerouslySetInnerHTML={{ __html: renderMarkdown(preview.text) }}
          />
        )}
        {preview?.kind === 'text' && (
          <Text component="pre" size="sm" mah="70vh" style={{ overflowY: 'auto', whiteSpace: 'pre-wrap' }}>
            {preview.text}
          </Text>
        )}
        {preview?.kind === 'pdf' && (
          <iframe title="PDF 预览" src={preview.url} style={{ width: '100%', height: '70vh', border: 0 }} />
        )}
        {preview?.kind === 'image' && (
          <Box mah="70vh" style={{ display: 'flex', justifyContent: 'center' }}>
            <img src={preview.url} alt={preview.name} style={{ maxHeight: '70vh', maxWidth: '100%' }} />
          </Box>
        )}
        {preview?.kind === 'file' && (
          <Stack align="center" py="xl">
            <Text c="dimmed" size="sm">
              该格式请下载后查看
            </Text>
            <Anchor href={preview.url} target="_blank" rel="noopener noreferrer">
              打开文件
            </Anchor>
          </Stack>
        )}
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
