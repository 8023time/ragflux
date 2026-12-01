import { Box, Flex } from '@mantine/core';
import { PageContainer } from '@/layout/components/PageContainer';
import { DatasetHeader } from './DatasetHeader';
import { DatasetList } from './DatasetsList';

export default function DatasetsPage() {
  return (
    <PageContainer>
      <Flex direction="column" h="100%">
        <Box px="xl" pt="xl">
          <DatasetHeader />
        </Box>
        <DatasetList />
      </Flex>
    </PageContainer>
  );
}
