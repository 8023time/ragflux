import { Box, ScrollArea } from '@mantine/core';
import { init } from 'pptx-preview';
import { useEffect, useRef, useState } from 'react';
import { RagFluxFailedState, RagFluxLoadingState } from '@/components/RagFluxState';
import { cn } from '@/utils/class-name';

export interface PptPreviewProps {
  url: string;
  className?: string;
}

export function PptPreview({ url, className }: PptPreviewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || !url) return;

    let cancelled = false;
    let viewer: ReturnType<typeof init> | null = null;

    async function load(root: HTMLDivElement) {
      try {
        setLoading(true);
        setFailed(false);
        root.innerHTML = '';

        const response = await fetch(url);
        if (!response.ok) throw new Error('演示文稿加载失败');

        const buffer = await response.arrayBuffer();
        if (cancelled) return;

        const width = root.clientWidth || 960;
        viewer = init(root, { width, height: Math.round((width * 9) / 16) });
        await viewer.preview(buffer);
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
      viewer?.destroy();
      container.innerHTML = '';
    };
  }, [url]);

  return (
    <Box className={cn('relative h-full min-h-0 w-full', className)}>
      <ScrollArea h="100%" scrollbars="y" offsetScrollbars="y" styles={{ content: { minHeight: '100%' } }}>
        <div ref={containerRef} className={cn('min-h-full w-full', failed && 'hidden')} />
      </ScrollArea>
      {loading && !failed && <RagFluxLoadingState className="absolute inset-0 z-10 bg-(--mantine-color-body)" />}
      {failed && <RagFluxFailedState className="absolute inset-0 h-full" description="演示文稿预览失败" />}
    </Box>
  );
}
