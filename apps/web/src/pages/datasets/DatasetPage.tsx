import { Box, Flex } from '@mantine/core';
import { useState } from 'react';
import { PageContainer } from '@/layout/components/PageContainer';
import { DatasetHeader } from '@/pages/datasets/DatasetHeader';
import { DatasetList } from '@/pages/datasets/DatasetList';

export default function DatasetPage() {
  const [page, setPage] = useState(1);

  return (
    <PageContainer>
      <Flex direction="column" h="100%">
        <Box px="xl" pt="xl">
          <DatasetHeader onCreated={() => setPage(1)} />
        </Box>
        <DatasetList page={page} onPageChange={setPage} />
      </Flex>
    </PageContainer>
  );
}
