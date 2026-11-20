import { Group } from '@mantine/core';
import { ChatBox } from '@/pages/chat/chat-box/ChatBox';
import { ChatSessionProvider } from '@/pages/chat/contexts/ChatSessionContext';
import { SidebarControlProvider } from '@/pages/chat/contexts/SidebarControlContext';
import { SessionSidebar } from '@/pages/chat/session-sidebar/SessionSidebar';
import './chat.css';

export default function ChatPage() {
  return (
    <SidebarControlProvider>
      <ChatSessionProvider>
        <Group h="100%" wrap="nowrap" gap="sm" align="stretch">
          <SessionSidebar />
          <ChatBox />
        </Group>
      </ChatSessionProvider>
    </SidebarControlProvider>
  );
}
