import { Table, ScrollArea } from '@mantine/core';
import type { CSSProperties, ReactNode } from 'react';
import { InfoPopover } from '@/components/InfoPopover';
import { RagFluxEmptyState } from '@/components/RagFluxEmpty';
import { Loading } from '@/components/loading';
import { TablePagination } from '@/components/table-pagination';
import { cn } from '@/utils/class-name';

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

export interface RagFluxTableProps<T> {
  columns: RagFluxTableColumn<T>[];
  data: T[];
  rowKey: (record: T) => string;
  loading?: boolean;
  emptyText?: string;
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
  emptyText = '暂无数据',
  className,
  pagination,
}: RagFluxTableProps<T>) {
  const isEmpty = !loading && data.length === 0;

  return (
    <div className={cn('flex min-h-0 w-full flex-1 flex-col', className)}>
      <ScrollArea
        flex={1}
        mih={0}
        scrollbars="y"
        offsetScrollbars="y"
        styles={{
          content: {
            width: '100%',
            minHeight: '100%',
            display: 'flex',
            flexDirection: 'column',
          },
        }}
      >
        <Table
          stickyHeader
          withRowBorders={false}
          horizontalSpacing={0}
          verticalSpacing={0}
          highlightOnHover
          className="shrink-0"
          styles={{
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
          }}
        >
          <Table.Thead bg="var(--table-header-bg)">
            <Table.Tr>
              {columns.map((column) => (
                <Table.Th key={column.key} style={{ width: column.width ?? '', textAlign: column.align ?? 'center' }}>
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

          {data.length > 0 && (
            <Table.Tbody>
              {data.map((record, index) => (
                <Table.Tr key={rowKey(record)}>
                  {columns.map((column) => {
                    const raw = record[column.key as keyof T];
                    return (
                      <Table.Td
                        key={column.key}
                        title={column.render ? undefined : String(raw ?? '')}
                        style={{
                          width: column.width ?? '',
                          textAlign: column.cellAlign ?? 'center',
                        }}
                      >
                        {column.render ? column.render(record, index) : String(raw ?? '-')}
                      </Table.Td>
                    );
                  })}
                </Table.Tr>
              ))}
            </Table.Tbody>
          )}
        </Table>

        {loading && data.length === 0 && (
          <div className="flex min-h-0 flex-1 items-center justify-center">
            <Loading className="min-h-40 w-full" />
          </div>
        )}

        {isEmpty && (
          <div className="flex min-h-0 flex-1 items-center justify-center">
            <RagFluxEmptyState description={emptyText} />
          </div>
        )}
      </ScrollArea>

      {pagination && pagination.total > 0 && (
        <div className="flex shrink-0 justify-end pr-2.5 pt-3">
          <TablePagination
            total={pagination.total}
            page={pagination.page}
            pageSize={pagination.pageSize}
            onPageChange={pagination.onPageChange}
            onPageSizeChange={pagination.onPageSizeChange}
          />
        </div>
      )}
    </div>
  );
}
