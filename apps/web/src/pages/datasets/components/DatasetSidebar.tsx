import { NavLink, Stack, Text, ThemeIcon } from '@mantine/core';
import { Database, FileText, FlaskConical } from 'lucide-react';
import { Link, useLocation } from 'react-router';
import { DatasetSearchParams } from '@/constants/dataset';
import { routePaths } from '@/routes';

interface DatasetSidebarProps {
  datasetId: string;
  datasetName: string;
  documentCount: number;
}

export function DatasetSidebar({ datasetId, datasetName, documentCount }: DatasetSidebarProps) {
  const { pathname } = useLocation();
  const documentsPath = routePaths.Dataset(datasetId);
  const retrievalPath = routePaths.DatasetRetrieval(datasetId);

  function withName(path: string) {
    return datasetName ? `${path}?${DatasetSearchParams.Name}=${encodeURIComponent(datasetName)}` : path;
  }

  return (
    <aside className="flex w-60 flex-col border-r border-[var(--mantine-color-default-border)]">
      <div className="flex items-center gap-3 px-4 py-4">
        <ThemeIcon variant="light" size="lg">
          <Database size={18} />
        </ThemeIcon>
        <div className="min-w-0">
          <Text fw={600} truncate>
            {datasetName || '知识库'}
          </Text>
          <Text size="xs" c="dimmed">
            {documentCount} 个文档
          </Text>
        </div>
      </div>
      <nav className="flex-1 overflow-y-auto px-2 pb-2">
        <Stack gap={2}>
          <NavLink
            className="sidebar-nav-item"
            component={Link}
            to={withName(documentsPath)}
            label="文档"
            leftSection={<FileText size={16} />}
            active={pathname === documentsPath}
          />
          <NavLink
            className="sidebar-nav-item"
            component={Link}
            to={withName(retrievalPath)}
            label="检索测试"
            leftSection={<FlaskConical size={16} />}
            active={pathname === retrievalPath}
          />
        </Stack>
      </nav>
    </aside>
  );
}
