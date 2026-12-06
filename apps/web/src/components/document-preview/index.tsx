import { lazy, Suspense, type ReactNode } from 'react';
import { FileType, FileTypeSuffixMap } from '@/constants/file';
import { RagFluxSkeleton } from '@/components/RagFluxSkeleton';
import type { HighlightRange } from '@/utils/highlight';

/**
 * 预览组件按文件类型懒加载。
 * 每个组件背后都拖着很重的依赖（pdfjs-dist、docx-preview、pptx-preview、
 * @js-preview/excel、shiki、react-markdown/highlight.js 等），只有查看对应格式
 * 时才下载对应的库，避免全部打进首屏 chunk。
 */
const ImagePreview = lazy(() => import('./ImagePreview').then((m) => ({ default: m.ImagePreview })));
const PdfPreview = lazy(() => import('./PdfPreview').then((m) => ({ default: m.PdfPreview })));
const TextPreview = lazy(() => import('./TextPreview').then((m) => ({ default: m.TextPreview })));
const ExcelPreview = lazy(() => import('./ExcelPreview').then((m) => ({ default: m.ExcelPreview })));
const DocPreview = lazy(() => import('./DocPreview').then((m) => ({ default: m.DocPreview })));
const PptPreview = lazy(() => import('./PptPreview').then((m) => ({ default: m.PptPreview })));
const MdPreview = lazy(() => import('./MdPreview').then((m) => ({ default: m.MdPreview })));
const AudioPreview = lazy(() => import('./AudioPreview').then((m) => ({ default: m.AudioPreview })));
const VideoPreview = lazy(() => import('./VideoPreview').then((m) => ({ default: m.VideoPreview })));
const CodePreview = lazy(() => import('./CodePreview').then((m) => ({ default: m.CodePreview })));
const PlaceholderPreview = lazy(() => import('./PlaceholderPreview').then((m) => ({ default: m.PlaceholderPreview })));

function resolveFileType(fileType: string) {
  const extension = fileType.toLowerCase();
  for (const type of Object.values(FileType)) {
    if (FileTypeSuffixMap[type].includes(extension)) return type;
  }
  return undefined;
}

export interface DocumentPreviewProps {
  fileType: string;
  url: string;
  className?: string;
  highlight?: HighlightRange;
}

function withFallback(node: ReactNode) {
  return (
    <Suspense fallback={<RagFluxSkeleton variant="document" label="文档加载中" className="min-h-40" />}>
      {node}
    </Suspense>
  );
}

export function DocumentPreview({ fileType, url, className, highlight }: DocumentPreviewProps) {
  const type = resolveFileType(fileType);

  switch (type) {
    case FileType.PDF:
      return withFallback(<PdfPreview url={url} className={className} highlight={highlight} />);
    case FileType.Image:
      return withFallback(<ImagePreview url={url} className={className} />);
    case FileType.Text:
      return withFallback(<TextPreview url={url} className={className} highlight={highlight} />);
    case FileType.Code:
      return withFallback(<CodePreview url={url} extension={fileType} className={className} highlight={highlight} />);
    case FileType.Markdown:
      return withFallback(<MdPreview url={url} className={className} highlight={highlight} />);
    case FileType.Audio:
      return withFallback(<AudioPreview url={url} className={className} />);
    case FileType.Video:
      return withFallback(<VideoPreview url={url} className={className} />);
    case FileType.Word:
      return withFallback(<DocPreview url={url} className={className} highlight={highlight} />);
    case FileType.Spreadsheet:
      return withFallback(<ExcelPreview url={url} className={className} />);
    case FileType.Presentation:
      return withFallback(<PptPreview url={url} className={className} highlight={highlight} />);
    default:
      return withFallback(<PlaceholderPreview url={url} name={fileType} className={className} />);
  }
}
