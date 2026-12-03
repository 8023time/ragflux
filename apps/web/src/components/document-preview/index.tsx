import { FileType, FileTypeSuffixMap } from '@/constants/file';
import type { HighlightRange } from '@/utils/highlight';
import { ImagePreview } from './ImagePreview';
import { PdfPreview } from './PdfPreview';
import { TextPreview } from './TextPreview';
import { ExcelPreview } from './ExcelPreview';
import { DocPreview } from './DocPreview';
import { PptPreview } from './PptPreview';
import { MdPreview } from './MdPreview';
import { AudioPreview } from './AudioPreview';
import { VideoPreview } from './VideoPreview';
import { CodePreview } from './CodePreview';
import { PlaceholderPreview } from './PlaceholderPreview';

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

export function DocumentPreview({ fileType, url, className, highlight }: DocumentPreviewProps) {
  const type = resolveFileType(fileType);

  switch (type) {
    case FileType.PDF:
      return <PdfPreview url={url} className={className} highlight={highlight} />;
    case FileType.Image:
      return <ImagePreview url={url} className={className} />;
    case FileType.Text:
      return <TextPreview url={url} className={className} highlight={highlight} />;
    case FileType.Code:
      return <CodePreview url={url} extension={fileType} className={className} highlight={highlight} />;
    case FileType.Markdown:
      return <MdPreview url={url} className={className} highlight={highlight} />;
    case FileType.Audio:
      return <AudioPreview url={url} className={className} />;
    case FileType.Video:
      return <VideoPreview url={url} className={className} />;
    case FileType.Word:
      return <DocPreview url={url} className={className} highlight={highlight} />;
    case FileType.Spreadsheet:
      return <ExcelPreview url={url} className={className} />;
    case FileType.Presentation:
      return <PptPreview url={url} className={className} highlight={highlight} />;
    default:
      return <PlaceholderPreview url={url} name={fileType} className={className} />;
  }
}
