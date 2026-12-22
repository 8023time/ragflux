/**
 * 按扩展名把原文变成文本块或图片块。
 * 复杂 PDF 的版面解析不在本阶段，PDF 只抽文字，并给每个文本片段记录归一化矩形。
 */
import ExcelJS from 'exceljs';
import JSZip from 'jszip';
import mammoth from 'mammoth';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { fileExtension, imageMimeType, isImageExtension, isTextExtension } from './file-kind.js';

/** 文本片段在块文本里的字符区间和归一化定位矩形。 */
export type TextSegment = {
  start: number;
  end: number;
  left: number;
  right: number;
  top: number;
  bottom: number;
};

/** 解析后的一块原文。图片块没有文本，描述由视觉步骤补上。 */
export type ParsedBlock = {
  text: string;
  pageNumber: number;
  elementType: 'text' | 'image';
  mimeType: string;
  /** PDF 文本块带的片段矩形，非 PDF 文本块没有。 */
  segments?: TextSegment[];
};

const MAX_BLOCKS = 2000;

/** 按扩展名把原文变成文本块或图片块。复杂 PDF 的版面解析不在本阶段，PDF 只抽文字。
 * @param name 文件名
 * @param data 文件内容
 * @returns 文本块或图片块
 */
export async function parseFile(name: string, data: Buffer): Promise<ParsedBlock[]> {
  const extension = fileExtension(name);
  if (isImageExtension(extension)) {
    return [{ text: '', pageNumber: 1, elementType: 'image', mimeType: imageMimeType(extension) }];
  }
  if (extension === 'pdf') {
    return limitBlocks(await parsePdf(data));
  }
  if (extension === 'docx') {
    const result = await mammoth.extractRawText({ buffer: data });
    return limitBlocks([{ text: result.value, pageNumber: 0, elementType: 'text', mimeType: '' }]);
  }
  if (extension === 'xlsx') {
    return limitBlocks(await parseXlsx(data));
  }
  if (extension === 'pptx') {
    return limitBlocks(await parsePptx(data));
  }
  if (isTextExtension(extension)) {
    return limitBlocks([{ text: decodeText(data), pageNumber: 0, elementType: 'text', mimeType: '' }]);
  }
  throw new Error('不支持的文件类型');
}

/** 按页抽出 PDF 文字和每个文本片段的归一化矩形。
 * @param data PDF 内容
 * @returns 每页一个文本块
 */
async function parsePdf(data: Buffer): Promise<ParsedBlock[]> {
  const loadingTask = getDocument({ data: new Uint8Array(data), verbosity: 0 });
  try {
    const document = await loadingTask.promise;
    const blocks: ParsedBlock[] = [];
    for (let pageNumber = 1; pageNumber <= document.numPages; pageNumber += 1) {
      const page = await document.getPage(pageNumber);
      try {
        const viewport = page.getViewport({ scale: 1 });
        const textContent = await page.getTextContent();
        const parts: string[] = [];
        const segments: TextSegment[] = [];
        let cursor = 0;
        for (const item of textContent.items) {
          if (!('str' in item)) continue;
          const [x, y] = viewport.convertToViewportPoint(item.transform[4], item.transform[5]);
          segments.push({
            start: cursor,
            end: cursor + item.str.length,
            left: clamp01(x / viewport.width),
            right: clamp01((x + item.width) / viewport.width),
            top: clamp01((y - item.height) / viewport.height),
            bottom: clamp01(y / viewport.height),
          });
          parts.push(item.str);
          cursor += item.str.length;
          if (item.hasEOL) {
            parts.push('\n');
            cursor += 1;
          }
        }
        blocks.push({ text: parts.join(''), pageNumber, elementType: 'text', mimeType: '', segments });
      } finally {
        page.cleanup();
      }
    }
    return blocks;
  } finally {
    await loadingTask.destroy();
  }
}

/** 每个工作表合成一个文本块。
 * @param data 表格内容
 * @returns 每个工作表一个文本块
 */
async function parseXlsx(data: Buffer): Promise<ParsedBlock[]> {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(data as unknown as Parameters<typeof workbook.xlsx.load>[0]);
  const blocks: ParsedBlock[] = [];
  workbook.eachSheet((sheet, index) => {
    const lines = [`# ${sheet.name}`];
    sheet.eachRow((row) => {
      const values = Array.isArray(row.values) ? row.values.slice(1) : [];
      const line = values
        .map((cell) => cellToString(cell))
        .join('\t')
        .trim();
      if (line) {
        lines.push(line);
      }
    });
    blocks.push({ text: lines.join('\n'), pageNumber: index, elementType: 'text', mimeType: '' });
  });
  return blocks;
}

/** 把单元格值收成文本。公式取计算结果，富文本拼接各段。
 * @param value 单元格值
 * @returns 文本。空单元格为空字符串
 */
function cellToString(value: unknown): string {
  if (value == null) {
    return '';
  }
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
    return String(value);
  }
  if (value instanceof Date) {
    return value.toISOString();
  }
  if (typeof value === 'object') {
    const record = value as { text?: string; result?: unknown; richText?: { text?: string }[] };
    if (typeof record.text === 'string') {
      return record.text;
    }
    if (Array.isArray(record.richText)) {
      return record.richText.map((part) => part.text ?? '').join('');
    }
    if ('result' in record) {
      return cellToString(record.result);
    }
  }
  return '';
}

/** 从演示文稿里抽出每张幻灯片的文字。文本来自 ppt/slides 下的 slide*.xml。
 * @param data 演示文稿内容
 * @returns 每张幻灯片一个文本块
 */
async function parsePptx(data: Buffer): Promise<ParsedBlock[]> {
  const zip = await JSZip.loadAsync(data);
  const slides = Object.keys(zip.files)
    .filter((name) => /^ppt\/slides\/slide\d+\.xml$/i.test(name))
    .sort((left, right) => slideNumber(left) - slideNumber(right));
  const blocks: ParsedBlock[] = [];
  for (const name of slides) {
    const entry = zip.file(name);
    if (!entry) {
      continue;
    }
    const xml = await entry.async('string');
    const text = slideText(xml);
    if (text.trim()) {
      blocks.push({ text, pageNumber: slideNumber(name), elementType: 'text', mimeType: '' });
    }
  }
  return blocks;
}

/** 从幻灯片 XML 抽出文字。段落之间换行，同一段落里的文本串起来。
 * @param xml 幻灯片 XML
 * @returns 幻灯片文字
 */
function slideText(xml: string): string {
  const paragraphs: string[] = [];
  for (const paragraphXml of textCaptures(xml, /<a:p(?:\s[^>]*)?>([\s\S]*?)<\/a:p>/g)) {
    const text = paragraphText(paragraphXml);
    if (text) {
      paragraphs.push(text);
    }
  }
  return paragraphs.join('\n');
}

/** 抽出一段里的文本串，换行符转为换行，其余标签丢弃。
 * @param paragraphXml 段落 XML
 * @returns 段落文字
 */
function paragraphText(paragraphXml: string): string {
  const withBreaks = paragraphXml.replace(/<a:br\s*\/?>/g, '\n');
  return textCaptures(withBreaks, /<a:t(?:\s[^>]*)?>([\s\S]*?)<\/a:t>/g)
    .map(decodeXmlEntities)
    .join('');
}

/** 返回正则里所有匹配的第一个捕获组。
 * @param text 原文
 * @param regex 带一个捕获组的全局正则
 * @returns 捕获组列表
 */
function textCaptures(text: string, regex: RegExp): string[] {
  const captures: string[] = [];
  let match = regex.exec(text);
  while (match !== null) {
    if (match[1] !== undefined) {
      captures.push(match[1]);
    }
    match = regex.exec(text);
  }
  return captures;
}

/** 把幻灯片文件名里的序号取出来。
 * @param name 文件名
 * @returns 幻灯片序号
 */
function slideNumber(name: string): number {
  const match = name.match(/slide(\d+)\.xml$/i);
  return match ? Number(match[1]) : 0;
}

/** 解码 XML 文本里的常用实体。
 * @param text 含实体的文本
 * @returns 解码后的文本
 */
function decodeXmlEntities(text: string): string {
  return text
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, '&');
}

/** 按 UTF-8 解码，并去掉开头的 BOM。
 * @param data 文件内容
 * @returns 文本
 */
function decodeText(data: Buffer): string {
  const text = data.toString('utf8');
  return text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;
}

/** 限制解析块数量，过多时失败，避免一次写入失控。
 * @param blocks 解析结果
 * @returns 原结果
 */
function limitBlocks(blocks: ParsedBlock[]): ParsedBlock[] {
  if (blocks.length > MAX_BLOCKS) {
    throw new Error('解析结果过多');
  }
  return blocks;
}

/** 把坐标收敛到 0 到 1 之间，避免边界外的小数。
 * @param value 原始坐标
 * @returns 收敛后的坐标
 */
function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}
