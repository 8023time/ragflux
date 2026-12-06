import { Box, Center, Flex, ScrollArea, Table, type ScrollAreaProps, type TableProps } from '@mantine/core';
import type { CSSProperties, ReactNode } from 'react';
import { InfoPopover } from '@/components/InfoPopover';
import { RagFluxTableSkeleton } from '@/components/RagFluxSkeleton';
import { RagFluxEmptyState, RagFluxFailedState } from '@/components/RagFluxState';
import { TablePagination } from '@/components/table-pagination';

export type RagFluxColumnAlign = 'left' | 'center' | 'right';

export interface RagFluxTableColumn<T> {
  key: string;
  title: string;
  width?: CSSProperties['width'];
  align?: RagFluxColumnAlign;
  cellAlign?: RagFluxColumnAlign;
  tip?: string;
  render?: (record: T, index: number) => ReactNode;
}

const scrollAreaStyles = {
  content: {
    width: '100%',
    minWidth: 0,
    minHeight: '100%',
    display: 'flex',
    flexDirection: 'column',
  },
} satisfies ScrollAreaProps['styles'];

const tableStyles = {
  th: {
    fontWeight: 400,
    fontSize: 14,
    color: 'var(--table-header-color)',
    height: 50,
    padding: 8,
    whiteSpace: 'nowrap',
    verticalAlign: 'middle',
    backgroundColor: 'var(--table-header-bg)',
  },
  td: {
    fontSize: 14,
    padding: '12px 8px',
    borderBottom: '1px solid var(--table-border)',
    color: 'var(--table-cell-color)',
    height: 60,
    verticalAlign: 'middle',
  },
} satisfies TableProps['styles'];

function columnStyle(width: CSSProperties['width'] | undefined, align: RagFluxColumnAlign | undefined): CSSProperties {
  return {
    width: width ?? '',
    textAlign: align ?? 'center',
  };
}

export interface RagFluxTableProps<T> {
  columns: RagFluxTableColumn<T>[];
  data: T[];
  rowKey: (record: T) => string;
  loading?: boolean;
  failed?: boolean;
  emptyText?: string;
  failedText?: string;
  className?: string;
  pagination?: {
    total: number;
    page: number;
    pageSize: number;
    onPageChange: (page: number) => void;
    onPageSizeChange: (pageSize: number) => void;
  };
}

export function RagFluxTable<T>({
  columns,
  data,
  rowKey,
  loading = false,
  failed = false,
  emptyText = '暂无数据',
  failedText = '数据加载失败',
  className,
  pagination,
}: RagFluxTableProps<T>) {
  const showData = !loading && !failed && data.length > 0;
  const preparedColumns = columns.map((column) => ({
    key: column.key,
    title: column.title,
    tip: column.tip,
    render: column.render,
    headerStyle: columnStyle(column.width, column.align),
    cellStyle: columnStyle(column.width, column.cellAlign),
  }));

  return (
    <Flex direction="column" flex={1} mih={0} w="100%" className={className}>
      <ScrollArea flex={1} mih={0} scrollbars="y" offsetScrollbars="y" styles={scrollAreaStyles}>
        <Table
          stickyHeader
          withRowBorders={false}
          horizontalSpacing={0}
          verticalSpacing={0}
          highlightOnHover
          aria-busy={loading}
          className="shrink-0"
          styles={tableStyles}
        >
          {loading && <Table.Caption className="sr-only">表格内容加载中</Table.Caption>}
          <Table.Thead bg="var(--table-header-bg)">
            <Table.Tr>
              {preparedColumns.map((column) => (
                <Table.Th key={column.key} style={column.headerStyle}>
                  {column.tip ? (
                    <span className="inline-flex items-center justify-center gap-1">
                      {column.title}
                      <InfoPopover ariaLabel={`${column.title}说明`} info={column.tip} />
                    </span>
                  ) : (
                    column.title
                  )}
                </Table.Th>
              ))}
            </Table.Tr>
          </Table.Thead>

          {(showData || loading) && (
            <Table.Tbody>
              {loading ? (
                <RagFluxTableSkeleton columns={preparedColumns.length} />
              ) : (
                data.map((record, index) => (
                  <Table.Tr key={rowKey(record)}>
                    {preparedColumns.map((column) => {
                      const raw = record[column.key as keyof T];
                      return (
                        <Table.Td
                          key={column.key}
                          title={column.render ? undefined : String(raw ?? '')}
                          style={column.cellStyle}
                        >
                          {column.render ? column.render(record, index) : String(raw ?? '-')}
                        </Table.Td>
                      );
                    })}
                  </Table.Tr>
                ))
              )}
            </Table.Tbody>
          )}
        </Table>

        {!showData && !loading && (
          <Center flex={1} mih={0} w="100%">
            {failed ? <RagFluxFailedState description={failedText} /> : <RagFluxEmptyState description={emptyText} />}
          </Center>
        )}
      </ScrollArea>

      {showData && pagination && (
        <Box component="footer" className="flex shrink-0 justify-end pr-2.5 pt-3">
          <TablePagination
            total={pagination.total}
            page={pagination.page}
            pageSize={pagination.pageSize}
            onPageChange={pagination.onPageChange}
            onPageSizeChange={pagination.onPageSizeChange}
          />
        </Box>
      )}
    </Flex>
  );
}
