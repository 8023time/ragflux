import { ActionIcon, Button, Group, Stack, Textarea } from '@mantine/core';
import { schemaResolver, useForm } from '@mantine/form';
import { Square } from 'lucide-react';
import { z } from 'zod';
import { AudioButton } from '@/components/ui/audio-button';

const messageSchema = z.object({
  content: z.string().trim().min(1),
});

interface MessageInputProps {
  streaming: boolean;
  canSend: boolean;
  onSend: (content: string) => boolean;
  onStop: () => void;
}

export function MessageInput({ streaming, canSend, onSend, onStop }: MessageInputProps) {
  const form = useForm({
    mode: 'controlled',
    initialValues: { content: '' },
    validate: schemaResolver(messageSchema, { sync: true }),
  });

  const submit = form.onSubmit((values) => {
    if (onSend(values.content)) form.reset();
  });

  const flush = () => {
    if (canSend && form.values.content.trim()) {
      if (onSend(form.values.content)) form.reset();
    }
  };

  const appendTranscript = (text: string) => {
    form.setFieldValue('content', (previous) => `${previous}${text}`);
  };

  const inputDisabled = !canSend && !streaming;

  return (
    <Stack
      component="form"
      px="sm"
      py="xs"
      bg="var(--mantine-color-body)"
      style={{
        border: '1px solid var(--mantine-color-default-border)',
        borderRadius: 'var(--radius-xl)',
      }}
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      <Textarea
        autosize
        minRows={2}
        maxRows={8}
        disabled={inputDisabled}
        variant="unstyled"
        placeholder="输入问题，Enter 发送，Shift+Enter 换行"
        {...form.getInputProps('content', { withError: false })}
        onKeyDown={(event) => {
          if (event.key === 'Enter' && !event.shiftKey) {
            event.preventDefault();
            flush();
          }
        }}
      />
      <Group justify="space-between" align="center" wrap="nowrap" gap="xs">
        <AudioButton onResult={appendTranscript} disabled={!canSend} />
        {streaming ? (
          <ActionIcon type="button" size="lg" radius="xl" aria-label="停止生成" onClick={onStop}>
            <Square size={14} fill="currentColor" />
          </ActionIcon>
        ) : (
          <Button type="submit" size="xs" variant="filled" disabled={!form.values.content.trim() || !canSend}>
            发送
          </Button>
        )}
      </Group>
    </Stack>
  );
}
