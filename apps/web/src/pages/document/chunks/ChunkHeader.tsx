import { Button, Group, Text } from '@mantine/core';
import { ArrowLeft, Download } from 'lucide-react';
import { Link } from 'react-router';
import { useGetChunkParams } from '@/hooks/use-chunk-params';
import { useDownloadDocument, useFetchDocumentDetail } from '@/hooks/use-document-request';
import { routePaths } from '@/routes';

export function ChunkHeader() {
  const { documentId } = useGetChunkParams();
  const { data: documentResult } = useFetchDocumentDetail(documentId);
  const { downloadDocument, loading: downloading } = useDownloadDocument();
  const document = documentResult?.data;
  const datasetId = document?.datasetId ?? '';
  const name = document?.name ?? '';

  const backTo = datasetId ? routePaths.DatasetFiles(datasetId) : routePaths.Datasets;

  async function download() {
    if (!documentId) return;
    const { data: link } = await downloadDocument(documentId);
    if (!link) return;
    window.open(link.url, '_blank');
  }

  return (
    <Group justify="space-between" pb="xs">
      <Group gap="sm" wrap="nowrap">
        <Button component={Link} to={backTo} variant="subtle" color="gray" leftSection={<ArrowLeft size={16} />}>
          返回
        </Button>
        <Text size="sm" fw={500}>
          {name ? `${name} 的分块` : '分块'}
        </Text>
      </Group>
      <Button variant="default" leftSection={<Download size={16} />} loading={downloading} onClick={download}>
        下载源文件
      </Button>
    </Group>
  );
}
