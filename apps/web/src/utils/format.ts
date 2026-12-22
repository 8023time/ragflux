export function formatBytes(bytes: number) {
  if (!Number.isFinite(bytes) || bytes < 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  return `${(bytes / 1024 / 1024 / 1024).toFixed(1)} GB`;
}

export function nameInitial(value: string) {
  const text = value.trim();
  return (text.slice(0, 1) || '?').toUpperCase();
}

export const CHUNK_STRATEGIES = [
  {
    value: 'general',
    label: '通用文档',
    description: '普通文本、Markdown 与常规办公文档',
  },
  { value: 'book', label: '书籍', description: '按章、节组织长篇书籍与教材' },
  {
    value: 'paper',
    label: '学术论文',
    description: '保留摘要、章节、表格与公式结构',
  },
  {
    value: 'resume',
    label: '简历',
    description: '按信息、经历、教育与技能组织',
  },
  {
    value: 'qa',
    label: '问答对',
    description: '一组问题与答案生成一个独立分块',
  },
] as const;

export function strategyLabel(value: string) {
  const normalized = value === 'recursive' || value === 'fixed' || !value ? 'general' : value;
  return CHUNK_STRATEGIES.find((item) => item.value === normalized)?.label ?? '通用文档';
}
