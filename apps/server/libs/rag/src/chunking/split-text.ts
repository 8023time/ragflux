/**
 * 按知识库的 chunkStrategy 切分。未知策略回退到 general。
 */
import { RecursiveCharacterTextSplitter } from '@langchain/textsplitters';

const STRATEGIES: Record<string, { chunkSize: number; chunkOverlap: number; separators: string[] }> = {
  general: { chunkSize: 800, chunkOverlap: 120, separators: ['\n\n', '\n', '。', '！', '？', '. ', ' ', ''] },
  book: { chunkSize: 1200, chunkOverlap: 150, separators: ['\n第', '\nChapter', '\n# ', '\n\n', '\n', '。', ''] },
  paper: {
    chunkSize: 1000,
    chunkOverlap: 100,
    separators: ['\n# ', '\n## ', '\nAbstract', '\nIntroduction', '\n\n', '\n', ''],
  },
  resume: { chunkSize: 500, chunkOverlap: 40, separators: ['\n\n', '\n', '；', ';', ''] },
  qa: { chunkSize: 600, chunkOverlap: 0, separators: ['\nQ:', '\n问：', '\n问:', '\n\n', '\n', ''] },
};

type SplitPart = { text: string; start: number; end: number };

/** 按知识库的切分策略切分文本，并带回每个分块在原文中的字符区间。未知策略回退到 general。
 * @param strategy 切分策略
 * @param text 原文
 * @returns 去掉空白后的分块及字符区间
 */
export async function splitText(strategy: string, text: string): Promise<SplitPart[]> {
  const options = STRATEGIES[strategy] ?? STRATEGIES.general;
  const splitter = new RecursiveCharacterTextSplitter({
    chunkSize: options.chunkSize,
    chunkOverlap: options.chunkOverlap,
    separators: options.separators,
  });
  const parts = await splitter.splitText(text);
  return locateParts(text, parts);
}

/** 把切分结果映射回原文的字符区间。切分器可能去掉分隔符或产生重叠，用开头锚点定位起点，终点按文本长度近似。
 * @param text 原文
 * @param parts 切分结果
 * @returns 带回字符区间的分块
 */
function locateParts(text: string, parts: string[]): SplitPart[] {
  const located: SplitPart[] = [];
  let cursor = 0;
  for (const part of parts) {
    const trimmed = part.trim();
    if (!trimmed) {
      continue;
    }
    const start = locateStart(text, trimmed, cursor);
    if (start < 0) {
      continue;
    }
    located.push({ text: trimmed, start, end: start + trimmed.length });
    cursor = start + 1;
  }
  return located;
}

/** 从游标开始找分块在原文里的起点。整段找不到时退化为用开头 32 字定位。
 * @param text 原文
 * @param part 分块文本
 * @param cursor 起始查找位置
 * @returns 起点下标，找不到时为 -1
 */
function locateStart(text: string, part: string, cursor: number): number {
  const exact = text.indexOf(part, cursor);
  if (exact >= 0) {
    return exact;
  }
  return text.indexOf(part.slice(0, 32), cursor);
}

/** 粗略估算 token 数。中文按一字一个，英文按四字一个。
 * @param text 文本
 * @returns 至少为 1 的 token 数
 */
export function estimateTokens(text: string): number {
  let tokens = 0;
  for (const char of text) {
    tokens += char.charCodeAt(0) > 255 ? 1 : 0.25;
  }
  return Math.max(1, Math.ceil(tokens));
}
