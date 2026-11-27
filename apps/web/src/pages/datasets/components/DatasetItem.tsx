import type { DatasetListItem } from '@ragflux/shared/dataset';
import { ActionIcon, Card, Group, Text } from '@mantine/core';
import { Database, FileText, Trash2 } from 'lucide-react';
import { formatDate } from '@/utils/date';

function DatasetMark() {
  return (
    <span
      aria-hidden
      className="relative grid size-11 shrink-0 place-items-center overflow-hidden rounded-xl bg-(--mantine-primary-color-light) text-(--mantine-primary-color-light-color) shadow-[inset_0_0_0_1px_color-mix(in_srgb,currentColor_16%,transparent)]"
    >
      <span className="pointer-events-none absolute -top-3 -left-3 size-8 rounded-full bg-[color-mix(in_srgb,currentColor_18%,transparent)]" />
      <Database size={20} strokeWidth={1.75} className="relative" />
    </span>
  );
}

interface DatasetItemProps {
  dataset: DatasetListItem;
  onOpen: () => void;
  onDelete: () => void;
}

export function DatasetItem({ dataset, onOpen, onDelete }: DatasetItemProps) {
  return (
    <Card withBorder padding="lg" className="group cursor-pointer" onClick={onOpen}>
      <Group justify="space-between" mb="sm">
        <DatasetMark />
        <Group
          gap={4}
          className="pointer-events-none opacity-0 transition-opacity group-hover:pointer-events-auto group-hover:opacity-100"
          onClick={(event) => event.stopPropagation()}
        >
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
        <Text size="xs" c="dimmed" className="shrink-0">
          {formatDate(dataset.updatedAt)}
        </Text>
      </Group>
    </Card>
  );
}
