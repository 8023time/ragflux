import { Anchor, Box, Text } from '@mantine/core';
import { FileIcon } from '@/components/ui/FileIcon';
import { cn } from '@/utils/class-name';

export interface PlaceholderPreviewProps {
  url: string;
  name?: string;
  className?: string;
}

export function PlaceholderPreview({ url, name = 'file', className }: PlaceholderPreviewProps) {
  return (
    <Box className={cn('flex h-full min-h-0 w-full flex-col items-center justify-center gap-3', className)}>
      <FileIcon name={name} className="h-12" />
      <Text c="dimmed" size="sm">
        该格式暂不支持在线预览
      </Text>
      <Anchor href={url} target="_blank" rel="noopener noreferrer" size="sm">
        打开文件
      </Anchor>
    </Box>
  );
}
