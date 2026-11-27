import { Anchor, Breadcrumbs, Group, Text } from '@mantine/core';
import { Link } from 'react-router';
import { useGetChunkParams } from '@/hooks/use-chunk-params';
import { useFetchDocumentDetail } from '@/hooks/use-document-request';
import { routePaths } from '@/routes';

export function ChunkHeader() {
  const { documentId } = useGetChunkParams();
  const { data: documentResult } = useFetchDocumentDetail(documentId);
  const document = documentResult?.data;
  const datasetId = document?.datasetId ?? '';
  const name = document?.name ?? '';

  return (
    <Group px="xl" py="md">
      <Breadcrumbs>
        <Anchor component={Link} to={datasetId ? routePaths.DatasetFiles(datasetId) : routePaths.Datasets} size="sm">
          文件
        </Anchor>
        <Text size="sm" fw={500}>
          {name ? `${name} 的分块` : '分块'}
        </Text>
      </Breadcrumbs>
    </Group>
  );
}
