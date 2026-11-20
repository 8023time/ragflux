import { Center, Loader, Text } from '@mantine/core';

export interface LoadingProps {
  label?: string;
  className?: string;
}

export function Loading({ label = '加载中 . . .', className }: LoadingProps) {
  return (
    <Center className={className} role="status">
      <Loader size="sm" />
      <Text c="dimmed" ml="xs">
        {label}
      </Text>
    </Center>
  );
}
