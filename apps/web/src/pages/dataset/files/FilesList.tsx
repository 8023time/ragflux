import type { DocumentView } from '@ragflux/shared/document';
import {
  ActionIcon,
  Anchor,
  Badge,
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
import { Download, Eye, Play, Plus, RefreshCw, Search, Square, Trash2, Upload } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import { ConfirmModal } from '@/components/ConfirmModal';
import { RagFluxTable, type RagFluxTableColumn } from '@/components/ragFlux-table';
import { FileIcon } from '@/components/ui/FileIcon';
import {
  useCreateUploadUrl,
  useDeleteDocument,
  useDocumentListCache,
  useDownloadDocument,
  useParseDocument,
  useRegisterDocument,
  useStopDocument,
  useUpdateDocument,
  useUploadToStorage,
} from '@/hooks/use-document-request';
import { useFilesList } from './hooks/use-files-list';
import { PIPELINE, STATUS_TEXT } from './status';
import { routePaths } from '@/routes';
import { formatDate } from '@/utils/date';
import { ACCEPT_FILES } from '@/constants/file';

export function FilesList() {
  const { page, setPage, pageSize, setPageSize, total, filesList, loading, failed, isEmpty, keyword, setKeyword } =
    useFilesList();
  const { reload } = useDocumentListCache();
  const { createUploadUrl } = useCreateUploadUrl();
  const { registerDocument } = useRegisterDocument();
  const { downloadDocument } = useDownloadDocument();
  const { stopDocument } = useStopDocument();
  const { parseDocument } = useParseDocument();
  const { updateDocument } = useUpdateDocument();
  const { deleteDocument } = useDeleteDocument();
  const { uploadToStorage } = useUploadToStorage();
  const [uploading, setUploading] = useState(false);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<DocumentView | null>(null);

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
    window.open(routePaths.DocumentDetail(doc.id), '_blank', 'noopener,noreferrer');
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
          <FileIcon name={doc.name} className="h-6" />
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
      key: 'updatedAt',
      title: '更新时间',
      width: 155,
      cellAlign: 'center',
      render: (doc) => (
        <Text size="sm" c="dimmed" ta="center" style={{ whiteSpace: 'nowrap' }}>
          {formatDate(doc.updatedAt)}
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
            onChange={(event) => setKeyword(event.currentTarget.value)}
            className="w-60"
          />
          <Button variant="default" leftSection={<Plus size={18} />} onClick={() => setUploadOpen(true)}>
            上传文件
          </Button>
        </div>

        <RagFluxTable
          columns={columns}
          data={filesList}
          rowKey={(doc) => doc.id}
          loading={loading}
          failed={failed}
          failedText="加载文件失败"
          emptyText={keyword.trim() ? '没有匹配的文件' : '暂无数据'}
          pagination={
            !loading && !failed && !isEmpty
              ? {
                  total,
                  page,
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
        <Dropzone onDrop={(files) => uploadFiles(files)} accept={ACCEPT_FILES} loading={uploading} multiple>
          <Stack align="center" gap={4} py="md">
            <Upload size={28} />
            <Text size="sm">拖拽 txt / csv / md / pdf / docx / xlsx / 图片到此处，或点击上传</Text>
            <Text size="xs" c="dimmed">
              文件经预签名地址直传对象存储，登记后再解析
            </Text>
          </Stack>
        </Dropzone>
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
