import type { ChunkView } from '@ragflux/shared/chunk';
import { schemaResolver, useForm } from '@mantine/form';
import { Badge, Box, Button, Group, Paper, ScrollArea, Stack, Switch, Text, Textarea } from '@mantine/core';
import { useState } from 'react';
import { Loading } from '@/components/loading';
import { useGetChunkParams } from '@/hooks/use-chunk-params';
import { useFetchChunkList, useUpdateChunk } from '@/hooks/use-chunk-request';
import { chunkContentSchema } from '@/pages/chunk/schemas';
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

export function ChunkList() {
  const { documentId } = useGetChunkParams();
  const chunkList = useFetchChunkList();
  const { updateChunk } = useUpdateChunk();
  const items = chunkList.data?.data ?? [];
  const loading = Boolean(documentId) && chunkList.loading;
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const form = useForm({
    mode: 'controlled',
    initialValues: { content: '' },
    validate: schemaResolver(chunkContentSchema, { sync: true }),
  });

  function toggle(id: string) {
    setExpanded((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function startEdit(chunk: ChunkView) {
    setEditingId(chunk.id);
    form.setValues({ content: chunk.content });
    form.clearFieldError('content');
  }

  function cancelEdit() {
    setEditingId(null);
  }

  async function toggleEnabled(chunk: ChunkView) {
    await updateChunk({ chunkId: chunk.id, body: { enabled: !chunk.enabled } });
  }

  async function save(chunk: ChunkView) {
    const validation = form.validate();
    if (validation.hasErrors) return;
    const { content } = chunkContentSchema.parse(form.getValues());
    if (content === chunk.content) {
      setEditingId(null);
      return;
    }
    setSaving(true);
    try {
      await updateChunk({ chunkId: chunk.id, body: { content } });
      setEditingId(null);
    } finally {
      setSaving(false);
    }
  }

  return (
    <ScrollArea flex={1} px="xl" pb="xl">
      <Stack gap="sm">
        {loading ? <Loading className="py-20" /> : null}
        {!loading && items.length === 0 ? (
          <Paper withBorder py="xl" ta="center">
            <Text c="dimmed" size="sm">
              暂无分块
            </Text>
          </Paper>
        ) : null}
        {items.map((chunk) => {
          const structured = chunk.elementType !== 'text';
          const open = structured || expanded.has(chunk.id);
          return (
            <Paper key={chunk.id} withBorder p="md" style={{ opacity: chunk.enabled ? 1 : 0.6 }}>
              <Group wrap="nowrap" gap="sm">
                <Badge variant="light" color="gray">
                  {chunk.chunkIndex}
                </Badge>
                <Group gap="sm" flex={1}>
                  <Text size="xs" c="dimmed">
                    约 {chunk.tokenNum} tokens
                  </Text>
                  {chunk.elementType !== 'text' ? (
                    <Text size="xs" c="dimmed">
                      {TYPE_LABEL[chunk.elementType] ?? chunk.elementType}
                    </Text>
                  ) : null}
                  {chunk.pageNumber > 0 ? (
                    <Text size="xs" c="dimmed">
                      第 {chunk.pageNumber} 页
                    </Text>
                  ) : null}
                  {!chunk.enabled ? (
                    <Text size="xs" c="dimmed">
                      不参与检索
                    </Text>
                  ) : null}
                </Group>
                <Button variant="subtle" size="xs" color="gray" onClick={() => startEdit(chunk)}>
                  编辑
                </Button>
                <Switch
                  checked={chunk.enabled}
                  aria-label={chunk.enabled ? '点击禁用，禁用后不参与检索' : '点击启用'}
                  onChange={() => toggleEnabled(chunk)}
                />
              </Group>
              {editingId === chunk.id ? (
                <Stack gap="xs" mt="sm">
                  <Textarea minRows={6} autosize resize="vertical" {...form.getInputProps('content')} />
                  <Group justify="flex-end">
                    <Button variant="subtle" size="xs" color="gray" onClick={cancelEdit}>
                      取消
                    </Button>
                    <Button size="xs" disabled={saving} onClick={() => save(chunk)}>
                      {saving ? '保存中...' : '保存'}
                    </Button>
                  </Group>
                </Stack>
              ) : (
                <Box
                  className="md-body chunk-markdown"
                  mt="sm"
                  mah={open ? undefined : 72}
                  style={{ overflow: open ? undefined : 'hidden', cursor: structured ? undefined : 'pointer' }}
                  onClick={() => {
                    if (!structured) toggle(chunk.id);
                  }}
                  dangerouslySetInnerHTML={{ __html: renderMarkdown(chunk.content) }}
                />
              )}
            </Paper>
          );
        })}
      </Stack>
    </ScrollArea>
  );
}
