import { Box, ScrollArea, Text } from '@mantine/core';
import { useEffect, useRef, useState } from 'react';
import { RagFluxFailedState, RagFluxLoadingState } from '@/components/RagFluxState';
import { cn } from '@/utils/class-name';
import { charRangeFromPositions, splitHighlight, type HighlightRange } from '@/utils/highlight';

export interface TextPreviewProps {
  url: string;
  className?: string;
  highlight?: HighlightRange;
}

interface FetchResult {
  url: string;
  text?: string;
  failed?: boolean;
}

export function TextPreview({ url, className, highlight }: TextPreviewProps) {
  const [result, setResult] = useState<FetchResult | null>(null);
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const markRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch(url)
      .then((response) => (response.ok ? response.text() : Promise.reject()))
      .then((text) => !cancelled && setResult({ url, text }))
      .catch(() => !cancelled && setResult({ url, failed: true }));
    return () => {
      cancelled = true;
    };
  }, [url]);

  // result.url 与当前 url 比对，避免 url 切换后短暂渲染上一份文本。
  const ready = result?.url === url;
  const text = ready ? result?.text : undefined;

  const range = text !== undefined && highlight ? charRangeFromPositions(text, highlight.positions) : undefined;
  const parts = text !== undefined && range ? splitHighlight(text, range) : null;

  // 高亮位置变化时滚动到高亮处，处理方式和 PDF 预览一致。
  useEffect(() => {
    const viewport = viewportRef.current;
    const mark = markRef.current;
    if (!viewport || !mark) return;

    const viewportRect = viewport.getBoundingClientRect();
    const markRect = mark.getBoundingClientRect();
    const targetTop = viewport.scrollTop + markRect.top - viewportRect.top - viewportRect.height / 3;

    viewport.scrollTo({ top: Math.max(0, targetTop), behavior: 'smooth' });
  }, [range?.start, range?.end, url]);

  return (
    <Box key={url} className={cn('relative h-full min-h-0 w-full', className)}>
      {text !== undefined && (
        <ScrollArea viewportRef={viewportRef} h="100%" scrollbars="xy">
          <Text component="pre" className="m-0 whitespace-pre-wrap px-4" size="sm">
            {parts ? (
              <>
                {parts.before}
                <mark ref={markRef} className="ragflux-highlight">
                  {parts.hit}
                </mark>
                {parts.after}
              </>
            ) : (
              text
            )}
          </Text>
        </ScrollArea>
      )}
      {!ready && <RagFluxLoadingState className="absolute inset-0 z-10 bg-(--mantine-color-body)" />}
      {ready && result.failed && <RagFluxFailedState className="absolute inset-0 h-full" description="文本预览失败" />}
    </Box>
  );
}
