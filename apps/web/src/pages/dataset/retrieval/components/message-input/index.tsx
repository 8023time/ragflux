import { Button, Group, Stack, Textarea } from '@mantine/core';
import { schemaResolver, useForm } from '@mantine/form';
import { cn } from '@/utils/class-name';
import { messageSchema } from './schemas';

interface MessageInputProps {
  onSend: (content: string) => boolean;
  className?: string;
}

export function MessageInput({ onSend, className }: MessageInputProps) {
  const form = useForm({
    mode: 'controlled',
    initialValues: { content: '' },
    validate: schemaResolver(messageSchema, { sync: true }),
  });

  const handleSend = () => {
    const content = form.values.content.trim();
    if (!content) return;
    if (onSend(content)) form.reset();
  };

  return (
    <Stack
      component="form"
      gap={0}
      bg="var(--mantine-color-body)"
      style={{ border: '1px solid var(--mantine-color-default-border)', borderRadius: 'var(--radius-xl)' }}
      className={cn('px-sm py-xs', className)}
      onSubmit={(event) => {
        event.preventDefault();
        handleSend();
      }}
    >
      <Textarea
        autosize
        minRows={2}
        maxRows={8}
        variant="unstyled"
        px="md"
        pt="sm"
        pb="xs"
        placeholder="输入问题，Enter 发送，Shift+Enter 换行"
        {...form.getInputProps('content', { withError: false })}
        onKeyDown={(event) => {
          if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
            event.preventDefault();
            handleSend();
          }
        }}
      />

      <Group justify="flex-end" px="sm" pb="xs" pt={4}>
        <Button type="submit" size="sm" radius="md" disabled={!form.values.content.trim()}>
          发送
        </Button>
      </Group>
    </Stack>
  );
}
