import { Group } from '@mantine/core';
import { ChatBox } from './chat-box/ChatBox';
import { ChatSessionProvider } from './contexts/chat-session-context';
import { SidebarControlProvider } from './contexts/sidebar-control-context';
import { SessionSidebar } from './session-sidebar/SessionSidebar';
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
