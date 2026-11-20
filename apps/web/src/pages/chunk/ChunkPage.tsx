import { Flex } from '@mantine/core';
import { PageContainer } from '@/layout/components/PageContainer';
import { ChunkHeader } from '@/pages/chunk/ChunkHeader';
import { ChunkList } from '@/pages/chunk/ChunkList';

export default function ChunkPage() {
  return (
    <PageContainer>
      <Flex direction="column" h="100%">
        <ChunkHeader />
        <ChunkList />
      </Flex>
    </PageContainer>
  );
}
