import { Stack } from '@mantine/core';
import { ChatBody } from '@/pages/chat/chat-box/ChatBody';
import { ChatHeader } from '@/pages/chat/chat-box/ChatHeader';

export function ChatBox() {
  return (
    <Stack
      h="100%"
      flex={1}
      gap={0}
      miw={0}
      bg="var(--mantine-color-body)"
      style={{
        overflow: 'hidden',
        border: '1px solid var(--mantine-color-default-border)',
        borderRadius: 'var(--radius-xl)',
      }}
    >
      <ChatHeader />
      <ChatBody />
    </Stack>
  );
}
