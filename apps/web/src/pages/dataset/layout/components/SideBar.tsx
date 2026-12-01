import { FileText, FlaskConical, Settings } from 'lucide-react';
import { useParams } from 'react-router';
import { routePaths } from '@/routes';
import { RagFluxSider } from '@/components/RagFluxSider';

export function SideBar() {
  const { datasetId = '' } = useParams();
  const items = [
    {
      icon: <FileText size={16} />,
      label: '文件列表',
      to: routePaths.DatasetFiles(datasetId),
    },
    {
      icon: <FlaskConical size={16} />,
      label: '检索测试',
      to: routePaths.DatasetRetrieval(datasetId),
    },
    {
      icon: <Settings size={16} />,
      label: '知识库配置',
      to: routePaths.DatasetSetting(datasetId),
    },
  ];

  return (
    <aside className="h-full w-16 shrink-0 py-5 overflow-hidden rounded-xl bg-(--mantine-color-body) md:w-60">
      <RagFluxSider menuItems={items} />
    </aside>
  );
}
