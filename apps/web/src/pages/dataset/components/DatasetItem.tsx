import type { DatasetListItem } from '@ragflux/shared/dataset';
import { ActionIcon, Card, Group, Text, ThemeIcon } from '@mantine/core';
import { Database, FileText, Layers, Pencil, Trash2 } from 'lucide-react';
import { formatRelativeTime, strategyLabel } from '@/utils/format';

interface DatasetItemProps {
  dataset: DatasetListItem;
  onOpen: () => void;
  onEdit: () => void;
  onDelete: () => void;
}

export function DatasetItem({ dataset, onOpen, onEdit, onDelete }: DatasetItemProps) {
  return (
    <Card withBorder padding="lg" style={{ cursor: 'pointer' }} onClick={onOpen}>
      <Group justify="space-between" mb="sm">
        <ThemeIcon variant="light" size="lg">
          <Database size={18} />
        </ThemeIcon>
        <Group gap={4} onClick={(event) => event.stopPropagation()}>
          <ActionIcon variant="subtle" color="gray" aria-label="编辑" onClick={onEdit}>
            <Pencil size={16} />
          </ActionIcon>
          <ActionIcon variant="subtle" color="red" aria-label="删除" onClick={onDelete}>
            <Trash2 size={16} />
          </ActionIcon>
        </Group>
      </Group>
      <Text fw={600} truncate>
        {dataset.name}
      </Text>
      <Text size="xs" c="dimmed" lineClamp={2} mb="md">
        {dataset.description || '暂无描述'}
      </Text>
      <Group gap="lg" wrap="wrap">
        <Text size="xs" c="dimmed" className="inline-flex items-center gap-1">
          <FileText size={14} /> {dataset.documentCount} 文档
        </Text>
        <Text size="xs" c="dimmed" className="inline-flex items-center gap-1">
          <Layers size={14} /> {dataset.chunkCount} 分块
        </Text>
        <Text size="xs" c="dimmed">
          {strategyLabel(dataset.chunkStrategy)}
        </Text>
      </Group>
      <Group gap="lg" wrap="wrap" mt="xs">
        <Text size="xs" c="dimmed" truncate>
          嵌入 {dataset.embedModel || '未绑定'}
        </Text>
        <Text size="xs" c="dimmed" truncate>
          视觉 {dataset.visionModel || '未使用'}
        </Text>
        <Text size="xs" c="dimmed" className="shrink-0">
          {formatRelativeTime(dataset.updatedAt)}
        </Text>
      </Group>
    </Card>
  );
}
