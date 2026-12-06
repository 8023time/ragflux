import { Box, Group, Paper, Stack, Text } from '@mantine/core';
import { DocumentPreview } from '@/components/document-preview';
import { RagFluxSkeleton } from '@/components/RagFluxSkeleton';
import { RagFluxEmptyState, RagFluxFailedState } from '@/components/RagFluxState';
import { useFetchDocumentDetail, useFetchDocumentPreview } from '@/hooks/use-document-request';
import { getExtension } from '@/utils/document-util';
import { formatBytes } from '@/utils/format';
import { formatDate } from '@/utils/date';
import type { HighlightRange } from '@/utils/highlight';
import { useGetDocumentParams } from '@/pages/document/hooks/use-document-params';

export function DocumentView({ highlight }: { highlight?: HighlightRange }) {
  const { documentId } = useGetDocumentParams();
  const { data: documentResult } = useFetchDocumentDetail(documentId);
  const { data: previewResult, loading, isError } = useFetchDocumentPreview(documentId);
  const document = documentResult?.data;
  const name = document?.name ?? '';
  const fileUrl = previewResult?.data?.url ?? '';

  return (
    <Paper className="flex h-full min-h-0 min-w-0 flex-col overflow-hidden rounded-xl">
      <Stack gap={2} px="md" py="sm" className="min-w-0 shrink-0">
        <Text component="h2" size="lg" fw={600} truncate>
          {name || '文档预览'}
        </Text>
        <Group gap="md" wrap="nowrap">
          <Text size="xs" c="dimmed">
            文件大小: {formatBytes(document?.sizeBytes ?? 0)}
          </Text>
          <Text size="xs" c="dimmed">
            更新时间: {formatDate(document?.updatedAt ?? '')}
          </Text>
        </Group>
      </Stack>
      <Box className="min-h-0 flex-1 overflow-hidden">
        {loading ? (
          <RagFluxSkeleton variant="document" label="文档加载中" />
        ) : isError ? (
          <RagFluxFailedState className="h-full" description="文档预览加载失败" />
        ) : fileUrl ? (
          <DocumentPreview fileType={getExtension(name)} url={fileUrl} className="h-full" highlight={highlight} />
        ) : (
          <RagFluxEmptyState description="暂无预览" />
        )}
      </Box>
    </Paper>
  );
}
