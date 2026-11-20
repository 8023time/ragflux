import type { SessionView } from '@ragflux/shared/session';
import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { useGetChatSearchParams } from '@/hooks/use-chat-params';

/** 侧边栏里的会话。isNew 只存在于前端，表示这条还没写入数据库。 */
export type SidebarSession = SessionView & {
  isNew?: boolean;
};

interface ChatSessionState {
  sessionId: string | undefined;
  sessionName: string;
  setSessionName: (name: string) => void;
  hasEmptySession: boolean;
  setHasEmptySession: (value: boolean) => void;
  newSessions: SidebarSession[];
  addNewSession: (session: SidebarSession) => void;
  removeNewSession: (id: string) => void;
}

const ChatSessionContext = createContext<ChatSessionState | null>(null);

/**
 * 侧栏和聊天框拆开后仍要一起知道「当前是哪个会话」。
 * 会话编号以 URL 为准。还没落库的新建会话放在 newSessions 里，切走后仍然留在侧边栏顶部。
 */
export function ChatSessionProvider({ children }: { children: ReactNode }) {
  const { sessionId } = useGetChatSearchParams();
  const [sessionName, setSessionName] = useState('');
  const [namedSessionId, setNamedSessionId] = useState(sessionId);
  const [hasEmptySession, setHasEmptySession] = useState(false);
  const [newSessions, setNewSessions] = useState<SidebarSession[]>([]);

  const addNewSession = useCallback((session: SidebarSession) => {
    setNewSessions((current) => [session, ...current.filter((item) => item.id !== session.id)]);
  }, []);

  const removeNewSession = useCallback((id: string) => {
    setNewSessions((current) => current.filter((item) => item.id !== id));
  }, []);

  if (sessionId !== namedSessionId) {
    setNamedSessionId(sessionId);
    setSessionName('');
  }

  const value = useMemo(
    () => ({
      sessionId,
      sessionName,
      setSessionName,
      hasEmptySession,
      setHasEmptySession,
      newSessions,
      addNewSession,
      removeNewSession,
    }),
    [addNewSession, hasEmptySession, newSessions, removeNewSession, sessionId, sessionName],
  );

  return <ChatSessionContext.Provider value={value}>{children}</ChatSessionContext.Provider>;
}

export function useChatSession() {
  const session = useContext(ChatSessionContext);
  if (!session) throw new Error('useChatSession 必须在 ChatSessionProvider 内使用');
  return session;
}
