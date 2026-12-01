import { ActionIcon, Group, Paper, Text, Tooltip, Typography } from '@mantine/core';
import { SquareArrowOutUpRight } from 'lucide-react';
import type { RetrievalHit } from '@ragflux/shared/retrieval';
import { FileIcon } from '@/components/ui/FileIcon';
import { renderMarkdown } from '@/utils/markdown';

interface ChunkCardProps {
  hit: RetrievalHit;
  similarityName: string;
  onOpen: () => void;
}

export function ChunkCard({ hit, similarityName, onOpen }: ChunkCardProps) {
  return (
    <Paper withBorder p="md">
      <Group justify="space-between" wrap="nowrap" gap="sm" align="center">
        <Group gap="xs" wrap="nowrap" miw={0}>
          <FileIcon name={hit.documentName} className="h-5" />
          <Text size="sm" fw={600} truncate>
            {hit.documentName}
          </Text>
        </Group>
        <Group gap={8} wrap="nowrap">
          <Text size="xs" ff="monospace" c="dimmed">
            {similarityName}:{hit.score.toFixed(4)}
          </Text>
          <Tooltip label="查看该文件的切片" withArrow>
            <ActionIcon
              variant="light"
              color="blue"
              radius="md"
              aria-label={`查看「${hit.documentName}」的切片`}
              onClick={onOpen}
            >
              <SquareArrowOutUpRight size={16} />
            </ActionIcon>
          </Tooltip>
        </Group>
      </Group>
      <Typography className="md-body" mt="sm" dangerouslySetInnerHTML={{ __html: renderMarkdown(hit.content) }} />
    </Paper>
  );
}
