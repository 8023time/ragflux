const CODE_EXTENSIONS = new Set([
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
]);
const TEXT_EXTENSIONS = new Set([
  'txt',
  'csv',
  'md',
  'markdown',
  'mdx',
  'log',
  'json',
  'xml',
  'yaml',
  'yml',
  'html',
  'htm',
  ...CODE_EXTENSIONS,
]);
const IMAGE_EXTENSIONS = new Set(['png', 'jpg', 'jpeg', 'webp', 'gif', 'bmp']);
const SUPPORTED = new Set([...TEXT_EXTENSIONS, ...IMAGE_EXTENSIONS, 'docx', 'xlsx', 'pdf', 'pptx']);

/** 从文件名取出小写扩展名。没有扩展名时返回空字符串。
 * @param name 文件名或路径
 * @returns 扩展名
 */
export function fileExtension(name: string): string {
  const base = name.trim().split(/[/\\]/).pop() ?? '';
  const index = base.lastIndexOf('.');
  if (index <= 0) {
    return '';
  }
  return base.slice(index + 1).toLowerCase();
}

/** 判断文件是否在支持的解析范围内。
 * @param name 文件名或路径
 * @returns 支持时为 true
 */
export function isSupportedDocument(name: string): boolean {
  return SUPPORTED.has(fileExtension(name));
}

/** 判断扩展名是否按图片处理。
 * @param extension 小写扩展名
 * @returns 是图片时为 true
 */
export function isImageExtension(extension: string): boolean {
  return IMAGE_EXTENSIONS.has(extension);
}

/** 判断扩展名是否按纯文本处理。
 * @param extension 小写扩展名
 * @returns 是文本时为 true
 */
export function isTextExtension(extension: string): boolean {
  return TEXT_EXTENSIONS.has(extension);
}

/** 按扩展名返回上传和下载用的 Content-Type。未知类型为 application/octet-stream。
 * @param extension 小写扩展名
 * @returns Content-Type
 */
export function contentTypeForExtension(extension: string): string {
  switch (extension) {
    case 'pdf':
      return 'application/pdf';
    case 'png':
      return 'image/png';
    case 'jpg':
    case 'jpeg':
      return 'image/jpeg';
    case 'webp':
      return 'image/webp';
    case 'gif':
      return 'image/gif';
    case 'bmp':
      return 'image/bmp';
    case 'txt':
    case 'md':
    case 'markdown':
      return 'text/plain; charset=utf-8';
    case 'csv':
      return 'text/csv; charset=utf-8';
    case 'json':
      return 'application/json';
    case 'xml':
      return 'application/xml';
    case 'yaml':
    case 'yml':
      return 'text/yaml';
    case 'html':
    case 'htm':
      return 'text/html; charset=utf-8';
    case 'docx':
      return 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
    case 'xlsx':
      return 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
    case 'pptx':
      return 'application/vnd.openxmlformats-officedocument.presentationml.presentation';
    default:
      return TEXT_EXTENSIONS.has(extension) ? 'text/plain; charset=utf-8' : 'application/octet-stream';
  }
}

/** 按扩展名返回图片的媒体类型，不含字符集参数。
 * @param extension 小写扩展名
 * @returns 媒体类型
 */
export function imageMimeType(extension: string): string {
  return contentTypeForExtension(extension).split(';')[0] ?? 'application/octet-stream';
}
