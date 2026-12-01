import { Box, ScrollArea, Typography } from '@mantine/core';
import { useEffect, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import rehypeHighlight from 'rehype-highlight';
import remarkGfm from 'remark-gfm';
import { RagFluxFailedState, RagFluxLoadingState } from '@/components/RagFluxState';
import { cn } from '@/utils/class-name';

export interface MdPreviewProps {
  url: string;
  className?: string;
}

interface FetchResult {
  url: string;
  content?: string;
  failed?: boolean;
}

export function MdPreview({ url, className }: MdPreviewProps) {
  const [result, setResult] = useState<FetchResult | null>(null);

  useEffect(() => {
    let cancelled = false;

    fetch(url)
      .then((response) => {
        if (!response.ok) throw new Error('Markdown 加载失败');
        return response.text();
      })
      .then((content) => {
        if (!cancelled) setResult({ url, content });
      })
      .catch(() => {
        if (!cancelled) setResult({ url, failed: true });
      });

    return () => {
      cancelled = true;
    };
  }, [url]);

  const ready = result?.url === url;
  const failed = ready && !!result.failed;
  const content = ready && !result.failed ? result.content : undefined;

  return (
    <Box className={cn('relative h-full min-h-0 w-full', className)}>
      {content && (
        <ScrollArea h="100%" scrollbars="xy">
          <Typography className="md-body px-4">
            <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeHighlight]}>
              {content}
            </ReactMarkdown>
          </Typography>
        </ScrollArea>
      )}
      {!ready && <RagFluxLoadingState className="absolute inset-0 z-10 bg-(--mantine-color-body)" />}
      {failed && <RagFluxFailedState className="absolute inset-0 h-full" description="Markdown 预览失败" />}
    </Box>
  );
}
