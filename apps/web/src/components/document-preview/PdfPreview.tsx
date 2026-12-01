import { Box, ScrollArea } from '@mantine/core';
import { useCallback, useEffect, useState } from 'react';
import { Document, Page, pdfjs } from 'react-pdf';
import { Virtuoso } from 'react-virtuoso';
import { RagFluxFailedState, RagFluxLoadingState } from '@/components/RagFluxState';
import { cn } from '@/utils/class-name';

pdfjs.GlobalWorkerOptions.workerSrc = new URL('pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url).toString();

const SCROLLBAR_SIZE = 8;
const SCROLLBAR_GAP = SCROLLBAR_SIZE + 8;

export interface PdfPreviewProps {
  url: string;
  className?: string;
}

export function PdfPreview({ url, className }: PdfPreviewProps) {
  return <PdfPreviewInner key={url} url={url} className={className} />;
}

function PdfPreviewInner({ url, className }: PdfPreviewProps) {
  const [viewport, setViewport] = useState<HTMLDivElement | null>(null);
  const [width, setWidth] = useState(0);
  const [numPages, setNumPages] = useState(0);
  const [aspect, setAspect] = useState<number | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!viewport) return;
    const observer = new ResizeObserver(([entry]) => {
      if (!entry) return;
      const next = Math.max(Math.floor(entry.contentRect.width) - SCROLLBAR_GAP, 0);
      setWidth((w) => (Math.abs(w - next) <= 1 ? w : next));
    });
    observer.observe(viewport);
    return () => observer.disconnect();
  }, [viewport]);

  const handleLoadSuccess = useCallback((pdf: pdfjs.PDFDocumentProxy) => {
    setNumPages(pdf.numPages);
    void pdf.getPage(1).then((page) => {
      const vp = page.getViewport({ scale: 1 });
      if (vp.width > 0) setAspect(vp.height / vp.width);
    });
  }, []);

  const pageHeight = aspect === null ? 0 : Math.round(width * aspect);
  const canRender = numPages > 0 && width > 0 && pageHeight > 0;

  return (
    <Box className={cn('relative h-full min-h-0 w-full', className)}>
      <Document
        file={url}
        className="absolute inset-0"
        loading={<RagFluxLoadingState className="h-full" />}
        error={<RagFluxFailedState className="h-full" description="PDF 加载失败" />}
        onLoadSuccess={handleLoadSuccess}
      >
        <ScrollArea viewportRef={setViewport} className="h-full w-full" scrollbarSize={SCROLLBAR_SIZE} type="scroll">
          {canRender && viewport && (
            <Virtuoso
              customScrollParent={viewport}
              totalCount={numPages}
              computeItemKey={(index) => index + 1}
              defaultItemHeight={pageHeight + 12}
              increaseViewportBy={pageHeight}
              itemContent={(index) => (
                <div className="mb-3" style={{ height: pageHeight }}>
                  <Page
                    pageNumber={index + 1}
                    width={width}
                    devicePixelRatio={1}
                    renderTextLayer={false}
                    renderAnnotationLayer={false}
                    loading={<div style={{ height: pageHeight }} />}
                    onRenderSuccess={index === 0 ? () => setReady(true) : undefined}
                    onRenderError={index === 0 ? () => setReady(true) : undefined}
                    className="mx-auto overflow-hidden"
                  />
                </div>
              )}
            />
          )}
        </ScrollArea>
      </Document>
      {canRender && !ready && <RagFluxLoadingState className="absolute inset-0 z-10 bg-(--mantine-color-body)" />}
    </Box>
  );
}
