import { Box, ScrollArea } from '@mantine/core';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Document, Page, pdfjs } from 'react-pdf';
import { RagFluxFailedState, RagFluxLoadingState } from '@/components/RagFluxState';
import { cn } from '@/utils/class-name';
import type { HighlightRange } from '@/utils/highlight';
import type { ChunkPosition } from '@ragflux/shared/chunk';

pdfjs.GlobalWorkerOptions.workerSrc = new URL('pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url).toString();

export interface PdfPreviewProps {
  url: string;
  className?: string;
  highlight?: HighlightRange;
}

export function PdfPreview({ url, className, highlight }: PdfPreviewProps) {
  const [pages, setPages] = useState(0); // PDF 总页数
  const [pageWidth, setPageWidth] = useState(0); // PDF 页面渲染宽度

  const pageRefs = useRef(new Map<number, HTMLDivElement>()); // 存储每一页的 DOM 元素引用
  const viewportRef = useRef<HTMLDivElement | null>(null); // 存储滚动容器的 DOM 元素引用

  const targetPosition = highlight?.positions[0];
  const canRender = pages > 0 && pageWidth > 0;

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

  /**
   * 滚动到高亮位置
   * - 计算目标页面在滚动容器中的位置，并根据归一化后的坐标计算目标滚动位置
   * - 使用 smooth 滚动效果，提升用户体验
   * - 滚动位置为目标高亮位置的上方 1/5 页面高度
   * @param {ChunkPosition} position 高亮位置
   * @returns
   */
  const scrollToHighlight = (position: ChunkPosition) => {
    if (!viewportRef.current) return;

    const pageElement = pageRefs.current.get(position[0]);
    if (!pageElement) return;
    const viewportRect = viewportRef.current.getBoundingClientRect();
    const pageRect = pageElement.getBoundingClientRect();
    const pageTop = pageRect.top - viewportRect.top + viewportRef.current.scrollTop;
    const targetTop = pageTop + pageRect.height * position[3];

    viewportRef.current.scrollTo({
      top: targetTop - pageRect.height / 5,
      behavior: 'smooth',
    });
  };

  /**
   * 监听高亮位置变化，滚动到高亮位置
   * - 使用 requestAnimationFrame 优化滚动操作，避免频繁触发滚动
   * - 当目标页面不存在或高亮位置无效时，不执行滚动操作
   */
  useEffect(() => {
    if (!targetPosition || !canRender || !viewportRef.current) return;
    const targetPage = targetPosition[0];
    if (targetPage < 1 || targetPage > pages) return;

    let raf = 0;

    const scheduleScroll = () => {
      raf = requestAnimationFrame(() => {
        const pageElement = pageRefs.current.get(targetPage);
        if (!pageElement || pageElement.offsetHeight === 0) {
          scheduleScroll();
          return;
        }
        scrollToHighlight(targetPosition);
      });
    };

    scheduleScroll();

    return () => {
      cancelAnimationFrame(raf);
    };
  }, [targetPosition, canRender, pages, viewportRef]);

  /**
   * 监听滚动容器的宽度变化，动态更新页面渲染宽度
   * - 使用 ResizeObserver 监听滚动容器的宽度变化
   * - 使用 requestAnimationFrame 优化更新频率，避免频繁触发渲染
   * - 当宽度变化小于等于 1px 时，不更新页面渲染宽度，避免抖动
   */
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

  return (
    <Box key={url} className={cn('relative h-full min-h-0 w-full', className)}>
      <Document
        file={url}
        className="absolute inset-0"
        loading={<RagFluxLoadingState className="h-full" label="PDF 加载中..." />}
        error={<RagFluxFailedState className="h-full" description="PDF 加载失败" />}
        onLoadSuccess={(pdf) => {
          setPages(pdf.numPages);
        }}
      >
        <ScrollArea viewportRef={viewportRef} className="h-full w-full" scrollbarSize={8} type="scroll">
          {canRender &&
            Array.from({ length: pages }, (_, index) => {
              const pageNumber = index + 1;
              const positions = highlightsByPage.get(pageNumber);

              return (
                <div
                  key={pageNumber}
                  ref={(node) => {
                    if (node) {
                      pageRefs.current.set(pageNumber, node);
                    } else {
                      pageRefs.current.delete(pageNumber);
                    }
                  }}
                  className="relative mx-auto w-full"
                  style={{
                    marginBottom: pageNumber === pages ? 0 : 12,
                  }}
                >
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
                </div>
              );
            })}
        </ScrollArea>
      </Document>
    </Box>
  );
}
