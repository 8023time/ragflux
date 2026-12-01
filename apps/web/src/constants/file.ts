const fileIconModules = import.meta.glob('../assets/svg/file-icon/*.svg', {
  eager: true,
  import: 'default',
}) as Record<string, string>;

const FILE_ICON_ALIASES: Record<string, string> = {
  jpg: 'jpeg',
  md: 'markdown',
};

const fileIcons = Object.entries(fileIconModules).flatMap(([path, src]) => {
  const extension =
    path
      .split(/[/\\]/)
      .pop()
      ?.replace(/\.svg$/i, '')
      .toLowerCase() ?? '';
  if (!extension) return [];
  const alias = FILE_ICON_ALIASES[extension];
  return (alias ? [extension, alias] : [extension]).map((key) => [key, src] as const);
});

export enum FileType {
  PDF = 'pdf',
  Word = 'word',
  Spreadsheet = 'spreadsheet',
  Presentation = 'presentation',
  Image = 'image',
  Markdown = 'markdown',
  Code = 'code',
  Text = 'text',
  Html = 'html',
  Audio = 'audio',
  Video = 'video',
}

export const FileTypeSuffixMap: Record<FileType, string[]> = {
  [FileType.PDF]: ['pdf'],
  [FileType.Word]: ['doc', 'docx'],
  [FileType.Spreadsheet]: ['xls', 'xlsx', 'csv'],
  [FileType.Presentation]: ['ppt', 'pptx'],
  [FileType.Image]: ['jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp', 'svg', 'tiff'],
  [FileType.Markdown]: ['md', 'markdown', 'mdx'],
  [FileType.Code]: [
    'js',
    'jsx',
    'ts',
    'tsx',
    'py',
    'java',
    'c',
    'cpp',
    'h',
    'php',
    'go',
    'sh',
    'cs',
    'kt',
    'sql',
    'rs',
    'vue',
  ],
  [FileType.Text]: ['txt', 'log', 'json', 'xml', 'yaml', 'yml'],
  [FileType.Html]: ['htm', 'html'],
  [FileType.Audio]: ['mp3', 'wav', 'ogg', 'm4a', 'flac'],
  [FileType.Video]: ['mp4', 'webm', 'mov', 'avi'],
};

export const ACCEPT_FILES = [...Object.values(FileTypeSuffixMap).flat()].map((suffix) => `.${suffix}`);

export const FileIconSet = new Map(fileIcons);
