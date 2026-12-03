import { Box, ScrollArea } from '@mantine/core';
import { renderAsync } from 'docx-preview';
import { useEffect, useMemo, useRef, useState } from 'react';
import { RagFluxFailedState, RagFluxLoadingState } from '@/components/RagFluxState';
import { cn } from '@/utils/class-name';
import type { HighlightRange } from '@/utils/highlight';

export interface DocPreviewProps {
  url: string;
  className?: string;
  highlight?: HighlightRange;
}

export function DocPreview({ url, className, highlight }: DocPreviewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const bandRef = useRef<HTMLDivElement | null>(null);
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

        // ignoreWidth 去掉固定页宽，inWrapper 去掉居中的灰色外壳，让页面直接占满容器宽度，容器变窄时随 CSS 一起收缩。
        await renderAsync(buffer, root, undefined, { ignoreWidth: true, inWrapper: false });
        if (cancelled) return;

        // 默认样式只在灰色外壳里给页面加白底；去掉外壳后补上，保证深浅主题下都清晰，并给多页加间距。
        const style = document.createElement('style');
        style.textContent = 'section.docx { background: white; margin-bottom: 16px; }';
        root.appendChild(style);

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

  // Word 分块没有精确坐标，后端给的是全文归一化纵向条 [page, 0, 1, top, bottom]，用 top/bottom 占全文高度的比例粗略高亮。
  const band = useMemo(() => {
    const position = highlight?.positions[0];
    if (!position || position[4] <= position[3]) return undefined;
    return { top: clamp01(position[3]), height: clamp01(position[4] - position[3]) };
  }, [highlight?.positions]);

  // 定位变化时滚动到高亮条。等文档渲染完成（loading 结束）再滚，保证条的位置已经正确。
  useEffect(() => {
    if (loading || failed || !band) return;
    const viewport = viewportRef.current;
    const mark = bandRef.current;
    if (!viewport || !mark) return;

    const viewportRect = viewport.getBoundingClientRect();
    const markRect = mark.getBoundingClientRect();
    const targetTop = viewport.scrollTop + markRect.top - viewportRect.top - viewportRect.height / 3;

    viewport.scrollTo({ top: Math.max(0, targetTop), behavior: 'smooth' });
  }, [band, loading, failed, url]);

  return (
    <Box key={url} className={cn('relative h-full min-h-0 w-full', className)}>
      <ScrollArea viewportRef={viewportRef} h="100%" scrollbars="xy" styles={{ content: { minHeight: '100%' } }}>
        <div className="relative w-full">
          <div ref={containerRef} className={cn('w-full', failed && 'hidden')} />
          {!failed && band && (
            <div
              ref={bandRef}
              className="ragflux-highlight pointer-events-none absolute inset-x-0"
              style={{ top: `${band.top * 100}%`, height: `${band.height * 100}%` }}
            />
          )}
        </div>
      </ScrollArea>
      {loading && !failed && <RagFluxLoadingState className="absolute inset-0 z-10 bg-(--mantine-color-body)" />}
      {failed && <RagFluxFailedState className="absolute inset-0 h-full" description="文档预览失败" />}
    </Box>
  );
}

function clamp01(value: number) {
  return Math.max(0, Math.min(1, value));
}
