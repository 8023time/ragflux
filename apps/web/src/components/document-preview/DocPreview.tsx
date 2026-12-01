import { Box, ScrollArea } from '@mantine/core';
import { renderAsync } from 'docx-preview';
import { useEffect, useRef, useState } from 'react';
import { RagFluxFailedState, RagFluxLoadingState } from '@/components/RagFluxState';
import { cn } from '@/utils/class-name';

export interface DocPreviewProps {
  url: string;
  className?: string;
}

export function DocPreview({ url, className }: DocPreviewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || !url) return;

    let cancelled = false;

    async function load(root: HTMLDivElement) {
      try {
        setLoading(true);
        setFailed(false);
        root.innerHTML = '';

        const response = await fetch(url);
        if (!response.ok) throw new Error('文档加载失败');

        const buffer = await response.arrayBuffer();
        if (cancelled) return;

        await renderAsync(buffer, root);
        if (!cancelled) setLoading(false);
      } catch {
        if (!cancelled) {
          setFailed(true);
          setLoading(false);
        }
      }
    }

    load(container);

    return () => {
      cancelled = true;
      container.innerHTML = '';
    };
  }, [url]);

  return (
    <Box className={cn('relative h-full min-h-0 w-full', className)}>
      <ScrollArea h="100%" scrollbars="xy" styles={{ content: { minHeight: '100%' } }}>
        <div ref={containerRef} className={cn('min-h-full w-full', failed && 'hidden')} />
      </ScrollArea>
      {loading && !failed && <RagFluxLoadingState className="absolute inset-0 z-10 bg-(--mantine-color-body)" />}
      {failed && <RagFluxFailedState className="absolute inset-0 h-full" description="文档预览失败" />}
    </Box>
  );
}
