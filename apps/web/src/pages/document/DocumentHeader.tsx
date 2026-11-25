import { Anchor, Breadcrumbs, Button, Group, Text } from '@mantine/core';
import { FlaskConical } from 'lucide-react';
import { Link } from 'react-router';
import { useGetDatasetParams } from '@/hooks/use-dataset-params';
import { routePaths } from '@/routes';

export function DocumentHeader() {
  const { datasetId = '', datasetName = '' } = useGetDatasetParams();

  return (
    <Group justify="space-between" px="xl" py="md">
      <Breadcrumbs>
        <Anchor component={Link} to={routePaths.datasets} size="sm">
          知识库
        </Anchor>
        <Text size="sm" fw={500}>
          {datasetName || '文档'}
        </Text>
      </Breadcrumbs>
      <Button
        component={Link}
        to={routePaths.datasetRetrieval(datasetId)}
        variant="default"
        leftSection={<FlaskConical size={16} />}
      >
        检索测试
      </Button>
    </Group>
  );
}
