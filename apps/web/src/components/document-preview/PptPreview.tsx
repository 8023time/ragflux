import { Box, ScrollArea } from '@mantine/core';
import { init } from 'pptx-preview';
import { useEffect, useRef, useState } from 'react';
import { RagFluxFailedState, RagFluxLoadingState } from '@/components/RagFluxState';
import { cn } from '@/utils/class-name';
import type { HighlightRange } from '@/utils/highlight';

export interface PptPreviewProps {
  url: string;
  className?: string;
  highlight?: HighlightRange;
}

interface PreviewState {
  url: string;
  failed?: boolean;
}

export function PptPreview({ url, className, highlight }: PptPreviewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [result, setResult] = useState<PreviewState | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let cancelled = false;
    let viewer: ReturnType<typeof init> | null = null;
    let buffer: ArrayBuffer | null = null;
    let renderedWidth = 0;
    let generation = 0;
    let resizeTimer: ReturnType<typeof setTimeout> | null = null;

    async function render(root: HTMLDivElement) {
      // 只在首次加载时 fetch 文件内容，之后的重绘复用缓存。
      if (!buffer) {
        try {
          const response = await fetch(url);
          if (!response.ok) throw new Error('演示文稿加载失败');
          buffer = await response.arrayBuffer();
        } catch {
          if (!cancelled) setResult({ url, failed: true });
          return;
        }
      }
      if (cancelled) return;

      // 宽度没变就不重绘，避免纯高度变化、初始 ResizeObserver 触发等造成无谓的闪烁。
      const width = root.clientWidth || 960;
      if (width === renderedWidth) return;

      const gen = ++generation;
      try {
        root.innerHTML = '';
        viewer?.destroy();
        viewer = init(root, { width });
        renderedWidth = width;
        await viewer.preview(buffer);
        if (!cancelled && gen === generation) setResult({ url });
      } catch {
        if (!cancelled && gen === generation) setResult({ url, failed: true });
      }
    }

    // 容器宽度变化时（窗口缩放、侧栏开合等）按新宽度重绘，带防抖。
    function scheduleResize() {
      if (resizeTimer) clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        const root = containerRef.current;
        if (!cancelled && buffer && root) void render(root);
      }, 200);
    }

    void render(container);

    const observer = new ResizeObserver(scheduleResize);
    observer.observe(container);

    return () => {
      cancelled = true;
      if (resizeTimer) clearTimeout(resizeTimer);
      observer.disconnect();
      viewer?.destroy();
      container.innerHTML = '';
    };
  }, [url]);

  const ready = result?.url === url;
  const failed = ready && !!result.failed;

  // 页级定位：渲染完成后滚动到对应幻灯片。highlight.page 是 1-based 幻灯片序号，库内部是 0-based。
  useEffect(() => {
    const page = highlight?.page;
    if (!ready || failed || !page || page < 1) return;
    const slide = containerRef.current?.querySelector<HTMLElement>(`.pptx-preview-slide-wrapper-${page - 1}`);
    slide?.scrollIntoView({ block: 'start', behavior: 'smooth' });
  }, [ready, failed, highlight?.page]);

  return (
    <Box key={url} className={cn('relative h-full min-h-0 w-full', className)}>
      <ScrollArea h="100%" scrollbars="y" offsetScrollbars="y">
        <div ref={containerRef} className={cn('w-full', failed && 'hidden')} />
      </ScrollArea>
      {!ready && <RagFluxLoadingState className="absolute inset-0 z-10 bg-(--mantine-color-body)" />}
      {failed && <RagFluxFailedState className="absolute inset-0 h-full" description="演示文稿预览失败" />}
    </Box>
  );
}
