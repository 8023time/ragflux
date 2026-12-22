import { ActionIcon, Badge, Group, Progress, Stack, Text } from '@mantine/core';
import { Pause, Play, RotateCcw, X } from 'lucide-react';
import { FileIcon } from '@/components/ui/FileIcon';
import { formatBytes } from '@/utils/format';
import type { UploadTask } from '../hooks/use-upload-tasks';

const STATUS_TEXT: Record<UploadTask['status'], string> = {
  queued: '排队中',
  hashing: '计算指纹',
  uploading: '上传中',
  paused: '已暂停',
  success: '已完成',
  failed: '失败',
  cancelled: '已取消',
};

type UploadTaskListProps = {
  tasks: UploadTask[];
  onPause: (id: string) => void;
  onResume: (id: string) => void;
  onCancel: (id: string) => void;
};

export function UploadTaskList({ tasks, onPause, onResume, onCancel }: UploadTaskListProps) {
  if (tasks.length === 0) {
    return null;
  }

  return (
    <Stack gap="sm" mt="md">
      {tasks.map((task) => (
        <Stack key={task.id} gap={6} className="rounded-md border border-[var(--mantine-color-default-border)] p-3">
          <Group justify="space-between" wrap="nowrap" gap="sm">
            <Group gap="xs" wrap="nowrap" className="min-w-0">
              <FileIcon name={task.name} className="h-5" />
              <Text size="sm" truncate>
                {task.name}
              </Text>
            </Group>
            <Group gap={4} wrap="nowrap">
              <Badge variant="light" color={badgeColor(task.status)} size="xs">
                {STATUS_TEXT[task.status]}
              </Badge>
              {(task.status === 'hashing' || task.status === 'uploading') && (
                <ActionIcon variant="subtle" aria-label="暂停上传" onClick={() => onPause(task.id)}>
                  <Pause size={16} />
                </ActionIcon>
              )}
              {(task.status === 'paused' || task.status === 'failed') && (
                <ActionIcon
                  variant="subtle"
                  aria-label={task.status === 'failed' ? '重试上传' : '继续上传'}
                  onClick={() => onResume(task.id)}
                >
                  {task.status === 'failed' ? <RotateCcw size={16} /> : <Play size={16} />}
                </ActionIcon>
              )}
              {task.status !== 'success' && task.status !== 'cancelled' && (
                <ActionIcon variant="subtle" color="red" aria-label="取消上传" onClick={() => onCancel(task.id)}>
                  <X size={16} />
                </ActionIcon>
              )}
            </Group>
          </Group>
          <Progress value={task.progress} size="sm" />
          <Group justify="space-between">
            <Text size="xs" c="dimmed">
              {formatBytes(task.sizeBytes)}
            </Text>
            <Text size="xs" c="dimmed">
              {task.progress}%
            </Text>
          </Group>
          {task.error && (
            <Text size="xs" c="red">
              {task.error}
            </Text>
          )}
        </Stack>
      ))}
    </Stack>
  );
}

function badgeColor(status: UploadTask['status']): string {
  if (status === 'success') return 'green';
  if (status === 'failed') return 'red';
  if (status === 'paused' || status === 'cancelled') return 'gray';
  return 'blue';
}
