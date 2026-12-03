import type { ChunkPosition } from '@ragflux/shared/chunk';

/** 定位高亮。positions 是归一化矩形列表，page 是可选的页码，PDF 预览用它滚动到对应页。 */
export interface HighlightRange {
  page?: number;
  positions: ChunkPosition[];
}

/** 从定位矩形换算文本里的字符区间。文本/代码/markdown 预览把单一矩形的 top/bottom 比例回推成字符下标。 */
export function charRangeFromPositions(
  text: string,
  positions: ChunkPosition[] | undefined,
): { start: number; end: number } | undefined {
  const position = positions?.[0];
  if (!position) return undefined;
  const start = clamp(Math.round(position[3] * text.length), 0, text.length);
  const end = clamp(Math.round(position[4] * text.length), start, text.length);
  if (end <= start) return undefined;
  return { start, end };
}

/** 把文本按 [start, end) 切成三段，供预览高亮渲染。 */
export function splitHighlight(text: string, range?: { start: number; end: number }) {
  const start = clamp(range?.start ?? 0, 0, text.length);
  const end = clamp(range?.end ?? start, start, text.length);
  return { before: text.slice(0, start), hit: text.slice(start, end), after: text.slice(end) };
}

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(value, max));
}
