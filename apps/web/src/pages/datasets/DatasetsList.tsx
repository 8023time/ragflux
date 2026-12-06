import { useState } from 'react';
import { routePaths } from '@/routes';
import { useNavigate } from 'react-router';
import { Box, Center, Flex, ScrollArea } from '@mantine/core';
import { ConfirmModal } from '@/components/ConfirmModal';
import { CardContainer } from '@/components/CardContainer';
import { RagFluxSkeleton } from '@/components/RagFluxSkeleton';
import { RagFluxEmptyState, RagFluxFailedState } from '@/components/RagFluxState';
import { TablePagination } from '@/components/table-pagination';
import { useDeleteDataset } from '@/hooks/use-dataset-request';
import { DatasetItem } from './components/DatasetItem';
import { useDatasetsList } from './hooks/use-datasetsList';

export function DatasetList() {
  const navigate = useNavigate();
  const { page, setPage, pageSize, setPageSize, total, datasetsList, loading, failed, isEmpty } = useDatasetsList();
  const { deleteDataset } = useDeleteDataset();
  const [pendingDelete, setPendingDelete] = useState<null | {
    title: string;
    message: string;
    run: () => Promise<void>;
  }>(null);

  return (
    <Flex direction="column" flex={1} mih={0}>
      <ScrollArea
        flex={1}
        mih={0}
        scrollbars="y"
        styles={{
          content: {
            width: '100%',
            minWidth: 0,
            minHeight: '100%',
            display: 'flex',
            flexDirection: 'column',
          },
        }}
      >
        {loading ? (
          <Box px="xl" pb="xl">
            <RagFluxSkeleton variant="cards" label="知识库加载中" />
          </Box>
        ) : !failed && !isEmpty ? (
          <Box px="xl" pb="xl">
            <CardContainer>
              {datasetsList.map((dataset) => (
                <DatasetItem
                  key={dataset.id}
                  dataset={dataset}
                  onOpen={() => navigate(routePaths.DatasetFiles(dataset.id))}
                  onDelete={() =>
                    setPendingDelete({
                      title: '删除知识库',
                      message: `确定删除「${dataset.name}」吗？其中的文档与分块将一并删除，且不可恢复。`,
                      run: async () => {
                        await deleteDataset(dataset.id);
                      },
                    })
                  }
                />
              ))}
            </CardContainer>
          </Box>
        ) : (
          <Center flex={1} mih={0} w="100%">
            {failed ? (
              <RagFluxFailedState description="加载知识库失败" />
            ) : (
              <RagFluxEmptyState description="还没有知识库，点击右上角新建" />
            )}
          </Center>
        )}
      </ScrollArea>

      {!loading && !failed && !isEmpty && (
        <Box component="footer" px="xl" py="sm">
          <TablePagination
            total={total}
            page={page}
            pageSize={pageSize}
            onPageChange={(value) => setPage(value)}
            onPageSizeChange={(size) => {
              setPageSize(size);
              setPage(1);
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
        onConfirm={async () => {
          await pendingDelete?.run();
          setPendingDelete(null);
        }}
      />
    </Flex>
  );
}
