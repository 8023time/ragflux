import { DocumentList } from '@/pages/dataset/files/DocumentList';
import { HeaderCard } from '@/components/header-card';

export default function FilesPage() {
  return (
    <div className="flex h-full min-h-0 flex-1 flex-col px-5 pt-5">
      <HeaderCard className="shrink-0" title="文件列表" description="解析成功后才能问答哦。" />
      <DocumentList />
    </div>
  );
}
