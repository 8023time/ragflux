import { Box } from '@mantine/core';
import jsPreviewExcel from '@js-preview/excel';
import { useEffect, useRef, useState } from 'react';
import { RagFluxFailedState, RagFluxLoadingState } from '@/components/RagFluxState';
import { cn } from '@/utils/class-name';
import '@js-preview/excel/lib/index.css';

export interface ExcelPreviewProps {
  url: string;
  className?: string;
}

export function ExcelPreview({ url, className }: ExcelPreviewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const previewRef = useRef<ReturnType<typeof jsPreviewExcel.init> | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || !url) return;

    let cancelled = false;
    const preview = jsPreviewExcel.init(container);
    previewRef.current = preview;

    async function loadExcel() {
      try {
        setLoading(true);
        setFailed(false);

        const response = await fetch(url);
        if (!response.ok) throw new Error('表格加载失败');

        const blob = await response.blob();
        if (cancelled) return;

        await preview.preview(blob);
        if (!cancelled) setLoading(false);
      } catch {
        if (!cancelled) {
          setFailed(true);
          setLoading(false);
        }
      }
    }

    loadExcel();

    return () => {
      cancelled = true;
      previewRef.current = null;
      preview.destroy?.();
    };
  }, [url]);

  return (
    <Box className={cn('relative h-full min-h-0 w-full', className)}>
      <div ref={containerRef} className={cn('h-full w-full overflow-hidden', failed && 'hidden')} />
      {loading && !failed && <RagFluxLoadingState className="absolute inset-0 z-10 bg-(--mantine-color-body)" />}
      {failed && <RagFluxFailedState className="absolute inset-0 h-full" description="表格预览失败" />}
    </Box>
  );
}
