import { Box, ScrollArea, Text, Typography } from '@mantine/core';
import { useEffect, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import rehypeHighlight from 'rehype-highlight';
import remarkGfm from 'remark-gfm';
import { RagFluxFailedState, RagFluxLoadingState } from '@/components/RagFluxState';
import { cn } from '@/utils/class-name';
import { charRangeFromPositions, splitHighlight, type HighlightRange } from '@/utils/highlight';

export interface MdPreviewProps {
  url: string;
  className?: string;
  highlight?: HighlightRange;
}

interface FetchResult {
  url: string;
  content?: string;
  failed?: boolean;
}

export function MdPreview({ url, className, highlight }: MdPreviewProps) {
  const [result, setResult] = useState<FetchResult | null>(null);
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const markRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch(url)
      .then((response) => (response.ok ? response.text() : Promise.reject()))
      .then((content) => !cancelled && setResult({ url, content }))
      .catch(() => !cancelled && setResult({ url, failed: true }));
    return () => {
      cancelled = true;
    };
  }, [url]);

  const ready = result?.url === url;
  const failed = ready && !!result.failed;
  const content = ready && !result.failed ? result.content : undefined;

  const range = content && highlight ? charRangeFromPositions(content, highlight.positions) : undefined;
  const parts = content && range ? splitHighlight(content, range) : null;

  // 高亮位置变化时滚动到高亮处，处理方式和 TextPreview 一致。
  useEffect(() => {
    const viewport = viewportRef.current;
    const mark = markRef.current;
    if (!viewport || !mark) return;

    const viewportRect = viewport.getBoundingClientRect();
    const markRect = mark.getBoundingClientRect();
    const targetTop = viewport.scrollTop + markRect.top - viewportRect.top - viewportRect.height / 5;

    viewport.scrollTo({ top: Math.max(0, targetTop), behavior: 'smooth' });
  }, [range?.start, range?.end, url]);

  return (
    <Box key={url} className={cn('relative h-full min-h-0 w-full', className)}>
      {content && (
        <ScrollArea viewportRef={viewportRef} h="100%" scrollbars="xy">
          {parts ? (
            <Text component="pre" className="m-0 whitespace-pre-wrap px-4" size="sm">
              {parts.before}
              <mark ref={markRef} className="ragflux-highlight">
                {parts.hit}
              </mark>
              {parts.after}
            </Text>
          ) : (
            <Typography className="md-body px-4">
              <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeHighlight]}>
                {content}
              </ReactMarkdown>
            </Typography>
          )}
        </ScrollArea>
      )}
      {!ready && <RagFluxLoadingState className="absolute inset-0 z-10 bg-(--mantine-color-body)" />}
      {failed && <RagFluxFailedState className="absolute inset-0 h-full" description="Markdown 预览失败" />}
    </Box>
  );
}
