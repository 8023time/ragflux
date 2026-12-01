import { Box, ScrollArea, Text } from '@mantine/core';
import { useEffect, useState } from 'react';
import { RagFluxFailedState, RagFluxLoadingState } from '@/components/RagFluxState';
import { cn } from '@/utils/class-name';

export interface TextPreviewProps {
  url: string;
  className?: string;
}

interface FetchResult {
  url: string;
  text?: string;
  failed?: boolean;
}

export function TextPreview({ url, className }: TextPreviewProps) {
  const [result, setResult] = useState<FetchResult | null>(null);

  useEffect(() => {
    let cancelled = false;

    fetch(url)
      .then((response) => {
        if (!response.ok) throw new Error('文本加载失败');
        return response.text();
      })
      .then((text) => {
        if (!cancelled) setResult({ url, text });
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
  const text = ready && !result.failed ? result.text : undefined;

  return (
    <Box className={cn('relative h-full min-h-0 w-full', className)}>
      {text !== undefined && (
        <ScrollArea h="100%" scrollbars="xy">
          <Text component="pre" className="m-0 whitespace-pre-wrap px-4" size="sm">
            {text}
          </Text>
        </ScrollArea>
      )}
      {!ready && <RagFluxLoadingState className="absolute inset-0 z-10 bg-(--mantine-color-body)" />}
      {failed && <RagFluxFailedState className="absolute inset-0 h-full" description="文本预览失败" />}
    </Box>
  );
}
