import type { DatasetListItem } from '@ragflux/shared/dataset';
import { Box, Button, Center, Flex, Group, Pagination, ScrollArea, Stack, Text, ThemeIcon } from '@mantine/core';
import { Database } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { ConfirmModal } from '@/components/ConfirmModal';
import { Loading } from '@/components/loading';
import { DatasetSearchParams } from '@/constants/dataset';
import { useDeleteDataset, useFetchDatasetList } from '@/hooks/use-dataset-request';
import { DatasetItem } from '@/pages/dataset/components/DatasetItem';
import { DatasetEditor } from '@/pages/dataset/DatasetEditor';
import { routePaths } from '@/routes';
import { showRequestError } from '@/utils/request';

const DATASET_PAGE_SIZE = 12;

export function DatasetList({ page, onPageChange }: { page: number; onPageChange: (page: number) => void }) {
  const navigate = useNavigate();
  const { data: pageData, pending: loading, isError, refetch } = useFetchDatasetList(page, DATASET_PAGE_SIZE);
  const failed = isError && !pageData?.data;
  const items = pageData?.data?.items ?? [];
  const total = pageData?.data?.total ?? 0;
  const pageSize = pageData?.data?.pageSize ?? DATASET_PAGE_SIZE;
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const { deleteDataset } = useDeleteDataset();
  const [editing, setEditing] = useState<DatasetListItem | null>(null);
  const [pendingDelete, setPendingDelete] = useState<null | {
    title: string;
    message: string;
    run: () => Promise<void>;
  }>(null);

  function openDataset(dataset: DatasetListItem) {
    navigate(`${routePaths.dataset(dataset.id)}?${DatasetSearchParams.Name}=${encodeURIComponent(dataset.name)}`);
  }

  async function removeDataset(datasetId: string) {
    await deleteDataset(datasetId);
    if (items.length <= 1 && page > 1) onPageChange(page - 1);
    else await refetch();
  }

  return (
    <Flex direction="column" flex={1} mih={0}>
      <ScrollArea flex={1} scrollbars="y" styles={{ content: { width: '100%', minWidth: 0 } }}>
        <Box px="xl" pb="xl">
          {loading ? <Loading className="py-20" /> : null}
          {!loading && failed ? (
            <Center py={80}>
              <Stack align="center" gap="sm">
                <Text size="sm" c="dimmed">
                  知识库加载失败
                </Text>
                <Button variant="default" size="xs" onClick={() => refetch()}>
                  重试
                </Button>
              </Stack>
            </Center>
          ) : null}
          {!loading && !failed && items.length === 0 ? (
            <Center py={80}>
              <Stack align="center" gap="xs" c="dimmed">
                <ThemeIcon variant="light" size="xl" color="gray">
                  <Database size={22} />
                </ThemeIcon>
                <Text size="sm">还没有知识库，点击右上角新建</Text>
              </Stack>
            </Center>
          ) : null}
          {!loading && !failed && items.length > 0 ? (
            <div className="grid w-full justify-start gap-6 [grid-template-columns:repeat(auto-fill,minmax(min(100%,400px),400px))]">
              {items.map((dataset) => (
                <DatasetItem
                  key={dataset.id}
                  dataset={dataset}
                  onOpen={() => openDataset(dataset)}
                  onEdit={() => setEditing(dataset)}
                  onDelete={() =>
                    setPendingDelete({
                      title: '删除知识库',
                      message: `确定删除「${dataset.name}」吗？其中的文档与分块将一并删除，且不可恢复。`,
                      run: () => removeDataset(dataset.id),
                    })
                  }
                />
              ))}
            </div>
          ) : null}
        </Box>
      </ScrollArea>
      {!loading && total > 0 ? (
        <Group justify="flex-end" px="xl" py="sm">
          <Pagination value={page} total={pageCount} onChange={onPageChange} />
        </Group>
      ) : null}

      {editing ? (
        <DatasetEditor editing={editing} onClose={() => setEditing(null)} onSaved={() => setEditing(null)} />
      ) : null}

      <ConfirmModal
        open={Boolean(pendingDelete)}
        title={pendingDelete?.title ?? ''}
        message={pendingDelete?.message ?? ''}
        confirmText="删除"
        danger
        onCancel={() => setPendingDelete(null)}
        onConfirm={() => {
          const action = pendingDelete?.run;
          setPendingDelete(null);
          if (!action) return;
          action().catch((error) => showRequestError(error, '删除失败'));
        }}
      />
    </Flex>
  );
}
