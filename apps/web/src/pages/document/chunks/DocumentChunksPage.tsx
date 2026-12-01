import { Flex } from '@mantine/core';
import { PageContainer } from '@/layout/components/PageContainer';
import { ChunkHeader } from './ChunkHeader';
import { ChunkList } from './ChunkList';
import { DocumentView } from './components/document-view';

export default function DocumentChunksPage() {
  return (
    <Flex direction="column" className="h-full min-h-0">
      <ChunkHeader />
      <div className="min-h-0 min-w-0 flex-1">
        <PageContainer>
          <Flex direction="row" className="h-full gap-3 p-3">
            <div className="h-full w-[42%] min-h-0 min-w-0">
              <DocumentView />
            </div>
            <div aria-hidden="true" className="h-full w-px bg-(--mantine-color-default-border)" />
            <div className="h-full min-h-0 min-w-0 flex-1">
              <ChunkList />
            </div>
          </Flex>
        </PageContainer>
      </div>
    </Flex>
  );
}
