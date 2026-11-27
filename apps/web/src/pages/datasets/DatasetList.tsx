import type { DatasetListItem } from '@ragflux/shared/dataset';
import { Box, Button, Center, Flex, ScrollArea, Stack, Text } from '@mantine/core';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { ConfirmModal } from '@/components/ConfirmModal';
import { RagFluxEmptyState } from '@/components/RagFluxEmpty';
import { Loading } from '@/components/loading';
import { TablePagination } from '@/components/table-pagination';
import { useDeleteDataset, useFetchDatasetList } from '@/hooks/use-dataset-request';
import { DatasetItem } from '@/pages/datasets/components/DatasetItem';
import { routePaths } from '@/routes';
import { showRequestError } from '@/utils/request';
import { CardContainer } from '@/components/CardContainer';

export function DatasetList({ page, onPageChange }: { page: number; onPageChange: (page: number) => void }) {
  const navigate = useNavigate();
  const [pageSize, setPageSize] = useState(20);
  const { data: pageData, pending: loading, isError, refetch } = useFetchDatasetList(page, pageSize);
  const failed = isError && !pageData?.data;
  const items = pageData?.data?.items ?? [];
  const total = pageData?.data?.total ?? 0;
  const { deleteDataset } = useDeleteDataset();
  const [pendingDelete, setPendingDelete] = useState<null | {
    title: string;
    message: string;
    run: () => Promise<void>;
  }>(null);

  function openDataset(dataset: DatasetListItem) {
    navigate(routePaths.DatasetFiles(dataset.id));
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
          {loading && <Loading className="py-20" />}
          {!loading && failed && (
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
          )}
          {!loading && !failed && items.length === 0 && (
            <RagFluxEmptyState description="还没有知识库，点击右上角新建" />
          )}
          {!loading && !failed && items.length > 0 && (
            <CardContainer>
              {items.map((dataset) => (
                <DatasetItem
                  key={dataset.id}
                  dataset={dataset}
                  onOpen={() => openDataset(dataset)}
                  onDelete={() =>
                    setPendingDelete({
                      title: '删除知识库',
                      message: `确定删除「${dataset.name}」吗？其中的文档与分块将一并删除，且不可恢复。`,
                      run: () => removeDataset(dataset.id),
                    })
                  }
                />
              ))}
            </CardContainer>
          )}
        </Box>
      </ScrollArea>
      {!loading && total > 0 && (
        <Box component="footer" px="xl" py="sm">
          <TablePagination
            total={total}
            page={page}
            pageSize={pageSize}
            onPageChange={onPageChange}
            onPageSizeChange={(size) => {
              setPageSize(size);
              onPageChange(1);
            }}
          />
        </Box>
      )}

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
