import { Group, Pagination, Select, Text } from '@mantine/core';

interface TablePaginationProps {
  total: number;
  page: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
  pageSizeOptions?: number[];
}

export function TablePagination({
  total,
  page,
  pageSize = 20,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = [10, 20, 50, 100],
}: TablePaginationProps) {
  const pageCount = Math.max(1, Math.ceil(total / pageSize));

  return (
    <Group justify="flex-end" align="center" gap="sm" wrap="nowrap">
      <Text size="sm">总共 {total} 条</Text>
      <Pagination value={page} total={pageCount} onChange={onPageChange} />
      <Select
        aria-label="每页条数"
        w={104}
        allowDeselect={false}
        value={String(pageSize)}
        defaultValue={String(pageSize)}
        data={pageSizeOptions.map((size) => ({ value: String(size), label: `${size}条/页` }))}
        onChange={(value) => {
          if (value) onPageSizeChange(Number(value));
        }}
      />
    </Group>
  );
}
