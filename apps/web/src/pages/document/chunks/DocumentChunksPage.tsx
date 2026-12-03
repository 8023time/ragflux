import { Flex } from '@mantine/core';
import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { PageContainer } from '@/layout/components/PageContainer';
import type { HighlightRange } from '@/utils/highlight';
import { ChunkHeader } from './ChunkHeader';
import { ChunkList } from './ChunkList';
import { DocumentView } from './components/document-view';

export default function DocumentChunksPage() {
  const [searchParams] = useSearchParams();
  const [highlight, setHighlight] = useState<HighlightRange | undefined>();
  const target = readChunkTarget(searchParams);

  return (
    <Flex direction="column" className="h-full min-h-0">
      <ChunkHeader />
      <div className="min-h-0 min-w-0 flex-1">
        <PageContainer>
          <Flex direction="row" className="h-full gap-3 p-3">
            <div className="h-full w-[42%] min-h-0 min-w-0">
              <DocumentView highlight={highlight} />
            </div>
            <div aria-hidden="true" className="h-full w-px bg-(--mantine-color-default-border)" />
            <div className="h-full min-h-0 min-w-0 flex-1">
              <ChunkList onLocate={setHighlight} targetChunkId={target.chunkId} initialChunkIndex={target.chunkIndex} />
            </div>
          </Flex>
        </PageContainer>
      </div>
    </Flex>
  );
}

/** 从定位链接读取目标分块编号与序号。positions 已由分块列表提供，不再放进 URL。 */
function readChunkTarget(params: URLSearchParams): { chunkId?: string; chunkIndex?: number } {
  const chunkId = params.get('chunk') ?? undefined;
  const indexRaw = params.get('index');
  const index = indexRaw === null ? Number.NaN : Number(indexRaw);
  const chunkIndex = Number.isFinite(index) && index > 0 ? index : undefined;
  return { chunkId, chunkIndex };
}
