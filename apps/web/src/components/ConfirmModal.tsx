import { Button, Group, Modal, Text } from '@mantine/core';

export function ConfirmModal({
  open,
  title,
  message,
  confirmText = '确认',
  danger = false,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  message: string;
  confirmText?: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <Modal opened={open} onClose={onCancel} title={title} centered size="sm">
      <Text size="sm" c="dimmed">
        {message}
      </Text>
      <Group justify="flex-end" mt="lg">
        <Button variant="default" onClick={onCancel}>
          取消
        </Button>
        <Button color={danger ? 'red' : undefined} onClick={onConfirm}>
          {confirmText}
        </Button>
      </Group>
    </Modal>
  );
}
