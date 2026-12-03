import type { Ref } from 'react';
import type { ChunkView } from '@ragflux/shared/chunk';
import { Badge, Button, Checkbox, Group, Paper, Switch, Text, Typography } from '@mantine/core';
import { renderMarkdown } from '@/utils/markdown';
const TYPE_LABEL: Record<string, string> = {
  text: '文本',
  title: '标题',
  table: '表格',
  formula: '公式',
  image: '图片',
  chart: '图表',
  code: '代码',
  list: '列表',
};

interface ChunkCardProps {
  chunk: ChunkView;
  selected: boolean;
  open: boolean;
  canExpand: boolean;
  highlighted?: boolean;
  highlightRef?: Ref<HTMLDivElement>;
  onSelect: () => void;
  onToggleOpen: () => void;
  onEdit: () => void;
  onToggleEnabled: () => void;
  onLocate: () => void;
}

export function ChunkCard({
  chunk,
  selected,
  open,
  canExpand = true,
  highlighted = false,
  highlightRef,
  onSelect,
  onToggleOpen,
  onEdit,
  onToggleEnabled,
  onLocate,
}: ChunkCardProps) {
  const structured = chunk.elementType !== 'text';
  const expandable = canExpand && !structured;

  return (
    <Paper
      withBorder
      p="md"
      ref={highlightRef}
      style={{
        opacity: chunk.enabled ? 1 : 0.6,
        ...(highlighted
          ? {
              borderColor: 'var(--mantine-color-blue-4)',
              backgroundColor: 'var(--mantine-color-blue-light)',
              boxShadow: 'inset 3px 0 0 var(--mantine-color-blue-filled)',
            }
          : undefined),
      }}
    >
      <Group wrap="nowrap" gap="sm">
        <Checkbox checked={selected} onChange={onSelect} aria-label="选择分块" />
        <Badge variant="light" color="gray">
          {chunk.chunkIndex}
        </Badge>
        <Group gap="sm" flex={1} wrap="nowrap">
          <Text size="xs" c="dimmed">
            约 {chunk.tokenNum} tokens
          </Text>
          {structured && (
            <Text size="xs" c="dimmed">
              {TYPE_LABEL[chunk.elementType] ?? chunk.elementType}
            </Text>
          )}
          {chunk.pageNumber > 0 && (
            <Text size="xs" c="dimmed">
              第 {chunk.pageNumber} 页
            </Text>
          )}
          {!chunk.enabled && (
            <Text size="xs" c="dimmed">
              不参与检索
            </Text>
          )}
        </Group>
        <Button variant="subtle" size="xs" color="gray" onClick={onEdit}>
          编辑
        </Button>
        <Switch
          checked={chunk.enabled}
          aria-label={chunk.enabled ? '点击禁用，禁用后不参与检索' : '点击启用'}
          onChange={onToggleEnabled}
        />
      </Group>
      <Typography
        className="md-body cursor-pointer"
        mt="sm"
        mah={open ? undefined : 72}
        style={{ overflow: open ? undefined : 'hidden', cursor: expandable ? 'pointer' : undefined }}
        onClick={() => {
          if (chunk.elementType === 'text') onLocate();
          if (expandable) onToggleOpen();
        }}
        dangerouslySetInnerHTML={{ __html: renderMarkdown(chunk.content) }}
      />
    </Paper>
  );
}
