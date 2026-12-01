import { Box } from '@mantine/core';
import { useEffect, useState } from 'react';
import { RagFluxFailedState, RagFluxLoadingState } from '@/components/RagFluxState';
import { cn } from '@/utils/class-name';

export interface HtmlPreviewProps {
  url: string;
  className?: string;
}

interface FetchResult {
  url: string;
  html?: string;
  failed?: boolean;
}

export function HtmlPreview({ url, className }: HtmlPreviewProps) {
  const [result, setResult] = useState<FetchResult | null>(null);

  useEffect(() => {
    let cancelled = false;

    fetch(url)
      .then((response) => {
        if (!response.ok) throw new Error('HTML 加载失败');
        return response.text();
      })
      .then((html) => {
        if (!cancelled) setResult({ url, html });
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
  const html = ready && !result.failed ? result.html : undefined;

  return (
    <Box className={cn('relative h-full min-h-0 w-full', className)}>
      {html && (
        <iframe
          title="HTML 预览"
          sandbox=""
          srcDoc={html}
          referrerPolicy="no-referrer"
          className="h-full w-full border-0"
        />
      )}
      {!ready && <RagFluxLoadingState className="absolute inset-0 z-10 bg-(--mantine-color-body)" />}
      {failed && <RagFluxFailedState className="absolute inset-0 h-full" description="HTML 预览失败" />}
    </Box>
  );
}
