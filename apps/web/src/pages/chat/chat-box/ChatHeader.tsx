import { ActionIcon, Group, Text } from '@mantine/core';
import { PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { useGetChatSearchParams } from '@/hooks/use-chat-params';
import { useChatSession } from '@/pages/chat/contexts/ChatSessionContext';
import { useSidebarControl } from '@/pages/chat/contexts/SidebarControlContext';

export function ChatHeader() {
  const { isOpen, setIsOpen } = useSidebarControl();
  const { sessionName } = useChatSession();
  const { datasetName } = useGetChatSearchParams();

  return (
    <Group
      h={56}
      px="md"
      justify="space-between"
      style={{ borderBottom: '1px solid var(--mantine-color-default-border)' }}
    >
      <Group gap="xs" wrap="nowrap" miw={0}>
        <ActionIcon
          variant="subtle"
          color="gray"
          aria-label={isOpen ? '收起侧边栏' : '展开侧边栏'}
          aria-pressed={!isOpen}
          onClick={() => setIsOpen(!isOpen)}
        >
          {isOpen ? <PanelLeftClose size={18} /> : <PanelLeftOpen size={18} />}
        </ActionIcon>
        <Text c="dimmed" size="sm" truncate>
          {datasetName || '未选择知识库'}
        </Text>
        {sessionName ? (
          <Text size="sm" fw={500} truncate>
            / {sessionName}
          </Text>
        ) : null}
      </Group>
    </Group>
  );
}
