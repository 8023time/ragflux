import { Box, ScrollArea } from '@mantine/core';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Document, Page, pdfjs } from 'react-pdf';
import { RagFluxFailedState, RagFluxLoadingState } from '@/components/RagFluxState';
import { cn } from '@/utils/class-name';
import type { HighlightRange } from '@/utils/highlight';
import type { ChunkPosition } from '@ragflux/shared/chunk';

pdfjs.GlobalWorkerOptions.workerSrc = new URL('pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url).toString();

/** 页间距，与渲染时的 marginBottom 保持一致。 */
const PAGE_GAP = 12;

/** 返回第一个「底边越过 y」的页码（1 起）。offsets/heights 均已按页码排序。 */
function firstPagePast(offsets: number[], heights: number[], y: number): number {
  let lo = 0;
  let hi = offsets.length - 1;
  let ans = offsets.length;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    const offset = offsets[mid];
    const height = heights[mid];
    if (offset === undefined || height === undefined) break;
    if (offset + height > y) {
      ans = mid;
      hi = mid - 1;
    } else {
      lo = mid + 1;
    }
  }
  return ans + 1;
}

/** 返回最后一个「顶边在 y 之上」的页码（1 起）。 */
function lastPageBefore(offsets: number[], y: number): number {
  let lo = 0;
  let hi = offsets.length - 1;
  let ans = 0;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    const offset = offsets[mid];
    if (offset === undefined) break;
    if (offset < y) {
      ans = mid;
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }
  return ans + 1;
}

export interface PdfPreviewProps {
  url: string;
  className?: string;
  highlight?: HighlightRange;
}

export function PdfPreview({ url, className, highlight }: PdfPreviewProps) {
  const [pages, setPages] = useState(0); // PDF 总页数
  const [pageWidth, setPageWidth] = useState(0); // 页面渲染宽度
  const [aspectRatios, setAspectRatios] = useState<number[]>([]); // 每页宽高比（高/宽）
  const [range, setRange] = useState({ start: 1, end: 1 }); // 当前渲染窗口 [start, end]，1 起

  const viewportRef = useRef<HTMLDivElement | null>(null);
  const aliveRef = useRef(true);

  const targetPosition = highlight?.positions[0];
  const canRender = pages > 0 && pageWidth > 0 && aspectRatios.length === pages;

  // 每页渲染高度 = 宽度 × 宽高比。
  const pageHeights = useMemo(() => aspectRatios.map((ratio) => ratio * pageWidth), [aspectRatios, pageWidth]);

  // 每页顶部偏移（含页间距），用于定位滚动和窗口计算。
  const pageOffsets = useMemo(() => {
    const offsets: number[] = new Array(aspectRatios.length);
    let acc = 0;
    for (let i = 0; i < aspectRatios.length; i += 1) {
      const ratio = aspectRatios[i] ?? Math.SQRT2;
      offsets[i] = acc;
      acc += ratio * pageWidth + PAGE_GAP;
    }
    return offsets;
  }, [aspectRatios, pageWidth]);

  // 定位滚动只应在高亮变化或首次可渲染时触发，用 latest ref 读最新布局，
  // 避免把 pageOffsets/pageHeights 放进 effect 依赖后，缩放窗口也会重新滚动。
  const layoutRef = useRef({ pageOffsets, pageHeights });

  useEffect(() => {
    layoutRef.current = { pageOffsets, pageHeights };
  });

  const highlightsByPage = useMemo(() => {
    const map = new Map<number, ChunkPosition[]>();
    for (const position of highlight?.positions ?? []) {
      const page = position[0];
      const positions = map.get(page) ?? [];
      positions.push(position);
      map.set(page, positions);
    }
    return map;
  }, [highlight?.positions]);

  /** 按当前滚动位置推进渲染窗口，只渲染视口附近（上下各一个视口）的页。 */
  const updateWindow = useCallback(() => {
    const el = viewportRef.current;
    if (!el || pageWidth <= 0 || pageHeights.length === 0) return;
    const total = pageOffsets.length;
    const top = el.scrollTop;
    const bottom = top + el.clientHeight;
    const overscan = el.clientHeight;
    const start = Math.max(1, Math.min(total, firstPagePast(pageOffsets, pageHeights, Math.max(0, top - overscan))));
    const end = Math.max(1, Math.min(total, lastPageBefore(pageOffsets, bottom + overscan)));
    setRange((prev) => (prev.start === start && prev.end === end ? prev : { start, end }));
  }, [pageHeights, pageOffsets, pageWidth]);

  // 宽度变化时重算页面渲染宽度。保留原有防抖逻辑，1px 内不更新避免抖动。
  useEffect(() => {
    if (!viewportRef.current) return;

    let raf = 0;
    const observer = new ResizeObserver(([entry]) => {
      if (!entry) return;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const nextWidth = Math.floor(entry.contentRect.width);
        if (nextWidth <= 0) return;
        setPageWidth((prev) => (Math.abs(prev - nextWidth) <= 1 ? prev : nextWidth));
      });
    });

    observer.observe(viewportRef.current);

    return () => {
      observer.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [viewportRef]);

  // 卸载时标记失效，避免 onLoadSuccess 里的异步页高预读在卸载后继续写状态。
  useEffect(() => {
    aliveRef.current = true;
    return () => {
      aliveRef.current = false;
    };
  }, []);

  // 滚动时推进渲染窗口。
  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    el.addEventListener('scroll', updateWindow, { passive: true });
    return () => el.removeEventListener('scroll', updateWindow);
  }, [updateWindow, viewportRef]);

  // 首次可渲染时算出初始窗口。
  useEffect(() => {
    if (!canRender) return;
    updateWindow();
  }, [canRender, updateWindow]);

  // 高亮定位：按页高直接算滚动位置，无需等目标页挂载。
  useEffect(() => {
    if (!targetPosition || !canRender || !viewportRef.current) return;
    const targetPage = targetPosition[0];
    if (targetPage < 1 || targetPage > pages) return;

    const { pageOffsets: offsets, pageHeights: heights } = layoutRef.current;
    const top = offsets[targetPage - 1];
    const pageHeight = heights[targetPage - 1];
    if (top === undefined || pageHeight === undefined) return;
    const within = pageHeight * targetPosition[3];
    viewportRef.current.scrollTo({
      top: Math.max(0, top + within - viewportRef.current.clientHeight / 5),
      behavior: 'smooth',
    });
  }, [targetPosition, canRender, pages, viewportRef]);

  return (
    <Box key={url} className={cn('relative h-full min-h-0 w-full', className)}>
      <Document
        file={url}
        className="absolute inset-0"
        loading={<RagFluxLoadingState className="h-full" label="PDF 加载中..." />}
        error={<RagFluxFailedState className="h-full" description="PDF 加载失败" />}
        onLoadSuccess={async (pdf) => {
          setPages(pdf.numPages);
          try {
            const ratios: number[] = [];
            for (let i = 1; i <= pdf.numPages; i += 1) {
              const page = await pdf.getPage(i);
              const viewport = page.getViewport({ scale: 1 });
              ratios.push(viewport.height / viewport.width);
              if (!aliveRef.current) return;
            }
            if (aliveRef.current) setAspectRatios(ratios);
          } catch {
            // 尺寸预读失败时用 A4 比例兜底，避免预览卡死。
            if (aliveRef.current) setAspectRatios(Array.from({ length: pdf.numPages }, () => Math.SQRT2));
          }
        }}
      >
        <ScrollArea viewportRef={viewportRef} className="h-full w-full" scrollbarSize={8} type="scroll">
          {canRender &&
            Array.from({ length: pages }, (_, index) => {
              const pageNumber = index + 1;
              const positions = highlightsByPage.get(pageNumber);
              const inWindow = pageNumber >= range.start && pageNumber <= range.end;

              return (
                <div
                  key={pageNumber}
                  className="relative mx-auto w-full"
                  style={{
                    marginBottom: pageNumber === pages ? 0 : PAGE_GAP,
                    minHeight: pageHeights[index] ?? 0,
                  }}
                >
                  {inWindow && (
                    <>
                      <Page
                        pageNumber={pageNumber}
                        width={pageWidth}
                        devicePixelRatio={Math.min(window.devicePixelRatio || 1, 2)}
                        renderTextLayer={false}
                        renderAnnotationLayer={false}
                        loading={null}
                        className="overflow-hidden"
                      />
                      {positions && (
                        <div className="pointer-events-none absolute inset-0">
                          {positions.map((position, positionIndex) => (
                            <div
                              key={positionIndex}
                              className="ragflux-highlight absolute"
                              style={{
                                left: `${position[1] * 100}%`,
                                top: `${position[3] * 100}%`,
                                width: `${Math.max(0, position[2] - position[1]) * 100}%`,
                                height: `${Math.max(0, position[4] - position[3]) * 100}%`,
                              }}
                            />
                          ))}
                        </div>
                      )}
                    </>
                  )}
                </div>
              );
            })}
        </ScrollArea>
      </Document>
    </Box>
  );
}
