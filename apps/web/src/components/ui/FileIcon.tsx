import {
  File,
  FileAudio,
  FileCode,
  FileImage,
  FileSpreadsheet,
  FileText,
  FileVideo,
  Presentation,
  type LucideIcon,
} from 'lucide-react';
import { FileIconSet, FileType, FileTypeSuffixMap } from '@/constants/file';
import { cn } from '@/utils/class-name';
import { getExtension } from '@/utils/document-util';

const fallbackIcons: Record<FileType, LucideIcon> = {
  [FileType.PDF]: FileText,
  [FileType.Word]: FileText,
  [FileType.Spreadsheet]: FileSpreadsheet,
  [FileType.Presentation]: Presentation,
  [FileType.Image]: FileImage,
  [FileType.Markdown]: FileText,
  [FileType.Code]: FileCode,
  [FileType.Text]: FileText,
  [FileType.Html]: FileCode,
  [FileType.Audio]: FileAudio,
  [FileType.Video]: FileVideo,
};

function fileTypeOf(extension: string) {
  for (const type of Object.values(FileType)) {
    if (FileTypeSuffixMap[type].includes(extension)) return type;
  }
  return undefined;
}

export interface FileIconProps {
  name: string;
  className?: string;
}

export function FileIcon({ name, className }: FileIconProps) {
  const extension = getExtension(name);
  const src = FileIconSet.get(extension);
  const classNames = cn('h-8 w-auto shrink-0', className);

  if (src) return <img src={src} alt="icon" className={classNames} />;

  const type = fileTypeOf(extension);
  const Fallback = type ? fallbackIcons[type] : File;
  return <Fallback aria-hidden className={classNames} />;
}
