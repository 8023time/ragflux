import { schemaResolver, useForm } from '@mantine/form';
import { Button, Checkbox, Group, Modal, ScrollArea, Stack, Switch, Text, Textarea } from '@mantine/core';
import { useEffect, useRef, useState } from 'react';
import type { ChunkView } from '@ragflux/shared/chunk';
import { HeaderCard } from '@/components/header-card';
import { RagFluxSkeleton } from '@/components/RagFluxSkeleton';
import { RagFluxEmptyState, RagFluxFailedState } from '@/components/RagFluxState';
import { TablePagination } from '@/components/table-pagination';
import { useBatchUpdateChunks, useUpdateChunk } from '@/hooks/use-chunk-request';
import type { HighlightRange } from '@/utils/highlight';
import { ChunkCard } from './components/chunk-card';
import { useChunksList } from './hooks/use-chunks-list';
import { chunkContentSchema } from './schemas';

export function ChunkList({
  onLocate,
  targetChunkId,
  initialChunkIndex,
}: {
  onLocate?: (range: HighlightRange) => void;
  targetChunkId?: string;
  initialChunkIndex?: number;
}) {
  const { page, setPage, pageSize, setPageSize, total, chunksList, loading, failed, isEmpty } =
    useChunksList(initialChunkIndex);
  const { updateChunk } = useUpdateChunk();
  const { batchUpdateChunks, loading: batchLoading } = useBatchUpdateChunks();
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [omitted, setOmitted] = useState(true);
  const [openIds, setOpenIds] = useState<Set<string>>(new Set());
  const [editing, setEditing] = useState<ChunkView | null>(null);
  const [saving, setSaving] = useState(false);
  const [highlightedId, setHighlightedId] = useState<string | undefined>(targetChunkId);
  const resolvedTarget = useRef<string | undefined>(undefined);
  const targetCardRef = useRef<HTMLDivElement | null>(null);

  // 目标分块随当前页加载出来后，回填左侧预览高亮，并让列表里该卡片滚动到可视区。
  useEffect(() => {
    if (!targetChunkId || resolvedTarget.current === targetChunkId) return;
    const target = chunksList.find((chunk) => chunk.id === targetChunkId);
    if (!target) return;
    resolvedTarget.current = targetChunkId;
    onLocate?.({
      page: target.pageNumber > 0 ? target.pageNumber : undefined,
      positions: target.positions,
    });
    targetCardRef.current?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }, [targetChunkId, chunksList, onLocate]);

  const form = useForm({
    mode: 'controlled',
    initialValues: { content: '' },
    validate: schemaResolver(chunkContentSchema, { sync: true }),
  });

  const allSelected = chunksList.length > 0 && chunksList.every((chunk) => selected.has(chunk.id));
  const someSelected = chunksList.some((chunk) => selected.has(chunk.id));
  const indeterminate = someSelected && !allSelected;

  function isOpen(id: string) {
    return !omitted && openIds.has(id);
  }

  function toggleSelect(id: string) {
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleOpen(id: string) {
    if (omitted) return;
    setOpenIds((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function changeOmitted(checked: boolean) {
    setOmitted(checked);
    if (checked) setOpenIds(new Set());
  }

  function toggleSelectAll() {
    setSelected((current) => {
      const next = new Set(current);
      if (allSelected) {
        for (const chunk of chunksList) next.delete(chunk.id);
      } else {
        for (const chunk of chunksList) next.add(chunk.id);
      }
      return next;
    });
  }

  async function toggleEnabled(chunk: ChunkView) {
    await updateChunk({ chunkId: chunk.id, body: { enabled: !chunk.enabled } });
  }

  async function batchUpdate(enabled: boolean) {
    const chunkIds = [...selected];
    if (chunkIds.length === 0) return;
    await batchUpdateChunks({ chunkIds, enabled });
    setSelected(new Set());
  }

  function openEdit(chunk: ChunkView) {
    setEditing(chunk);
    form.setValues({ content: chunk.content });
    form.clearFieldError('content');
  }

  async function save() {
    if (!editing) return;
    const validation = form.validate();
    if (validation.hasErrors) return;
    const { content } = chunkContentSchema.parse(form.getValues());
    if (content === editing.content) {
      setEditing(null);
      return;
    }
    setSaving(true);
    try {
      await updateChunk({ chunkId: editing.id, body: { content } });
      setEditing(null);
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <div className="flex h-full min-h-0 flex-1 flex-col">
        <HeaderCard
          className="shrink-0"
          title="分块列表"
          description={total > 0 ? `共 ${total} 个分块，勾选后可统一启用或禁用` : '解析后自动切分为分块'}
        />

        <div className="flex shrink-0 items-center justify-between gap-4 px-1 py-3">
          <Group gap="sm" wrap="nowrap">
            <Checkbox
              checked={allSelected}
              indeterminate={indeterminate}
              onChange={toggleSelectAll}
              aria-label="全选本页分块"
            />
            <Text size="sm" c="dimmed">
              已选 {selected.size} 项
            </Text>
          </Group>
          <Group gap="sm">
            <Switch
              label="省略"
              checked={omitted}
              disabled={chunksList.length === 0}
              onChange={(event) => changeOmitted(event.currentTarget.checked)}
            />
            <Button
              variant="default"
              size="xs"
              disabled={selected.size === 0 || batchLoading}
              onClick={() => batchUpdate(false)}
            >
              统一禁用
            </Button>
            <Button
              variant="default"
              size="xs"
              disabled={selected.size === 0 || batchLoading}
              onClick={() => batchUpdate(true)}
            >
              统一启用
            </Button>
          </Group>
        </div>

        <ScrollArea className="min-h-0 flex-1" scrollbars="y" offsetScrollbars="y">
          {loading ? (
            <RagFluxSkeleton variant="chunks" label="分块加载中" className="px-2 pb-2" />
          ) : failed ? (
            <RagFluxFailedState className="py-16" description="分块加载失败" />
          ) : isEmpty ? (
            <RagFluxEmptyState className="py-16" description="暂无分块" />
          ) : (
            <Stack gap="sm" px="xs" pb="sm">
              {chunksList.map((chunk) => (
                <ChunkCard
                  key={chunk.id}
                  chunk={chunk}
                  selected={selected.has(chunk.id)}
                  open={isOpen(chunk.id)}
                  canExpand={!omitted}
                  highlighted={chunk.id === highlightedId}
                  highlightRef={chunk.id === targetChunkId ? targetCardRef : undefined}
                  onSelect={() => toggleSelect(chunk.id)}
                  onToggleOpen={() => toggleOpen(chunk.id)}
                  onEdit={() => openEdit(chunk)}
                  onToggleEnabled={() => toggleEnabled(chunk)}
                  onLocate={() => {
                    setHighlightedId(chunk.id);
                    onLocate?.({
                      page: chunk.pageNumber > 0 ? chunk.pageNumber : undefined,
                      positions: chunk.positions,
                    });
                  }}
                />
              ))}
            </Stack>
          )}
        </ScrollArea>

        {!loading && !failed && !isEmpty && (
          <div className="flex shrink-0 justify-end px-1 pt-3">
            <TablePagination
              total={total}
              page={page}
              pageSize={pageSize}
              onPageChange={(next) => {
                setPage(next);
                setSelected(new Set());
              }}
              onPageSizeChange={(size) => {
                setPageSize(size);
                setPage(1);
                setSelected(new Set());
              }}
            />
          </div>
        )}
      </div>

      <Modal opened={Boolean(editing)} onClose={() => setEditing(null)} title="编辑分块" centered>
        <Stack gap="sm">
          <Textarea label="分块内容" minRows={6} autosize resize="vertical" {...form.getInputProps('content')} />
          <Group justify="flex-end">
            <Button variant="subtle" color="gray" onClick={() => setEditing(null)}>
              取消
            </Button>
            <Button loading={saving} onClick={save}>
              保存
            </Button>
          </Group>
        </Stack>
      </Modal>
    </>
  );
}
