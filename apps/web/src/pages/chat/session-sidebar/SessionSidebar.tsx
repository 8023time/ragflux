import { ActionIcon, Group, ScrollArea, Select, Stack } from '@mantine/core';
import { CheckCheck, ListChecks, Plus, Trash2 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { ConfirmModal } from '@/components/ConfirmModal';
import { RagFluxSkeleton } from '@/components/RagFluxSkeleton';
import { RagFluxEmptyState } from '@/components/RagFluxState';
import { useDeleteSession, useFetchSessionList, useRenameSession } from '@/hooks/use-chat-request';
import { useFetchAllDatasets } from '@/hooks/use-dataset-request';
import { useChatSession, type SidebarSession } from '../contexts/chat-session-context';
import { useSidebarControl } from '../contexts/sidebar-control-context';
import { useChatUrlParams, useGetChatSearchParams } from '@/hooks/use-chat-params';
import { generatesessionId } from '@/utils/chat';
import { SessionItem } from './SessionItem';

export function SessionSidebar() {
  const { isOpen } = useSidebarControl();
  const { datasetId, datasetName, isNew } = useGetChatSearchParams();
  const { setDatasetId, setDataset, setSession } = useChatUrlParams();
  const {
    sessionId,
    sessionName,
    setSessionName,
    setHasEmptySession,
    newSessions,
    addNewSession,
    renameNewSession,
    removeNewSession,
    dropPersistedNewSessions,
  } = useChatSession();
  const { items: datasets } = useFetchAllDatasets();
  const { deleteSession } = useDeleteSession();
  const { renameSession } = useRenameSession();
  const [selecting, setSelecting] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(() => new Set());
  const [pendingIds, setPendingIds] = useState<string[]>([]);
  const [deleting, setDeleting] = useState(false);
  const [trackedDatasetId, setTrackedDatasetId] = useState(datasetId);
  const { data: sessionResult, loading: sessionsLoading } = useFetchSessionList();
  const sessions = useMemo(() => sessionResult?.data ?? [], [sessionResult?.data]);
  const sessionsPending = Boolean(datasetId) && sessionsLoading && sessionResult === undefined;
  const persistedSessions = useMemo(
    () => sessions.filter((item) => item.status === 1 && item.datasetId === datasetId),
    [sessions, datasetId],
  );
  const visibleSessions = useMemo((): SidebarSession[] => {
    const persistedIds = new Set(persistedSessions.map((item) => item.id));
    const drafts = newSessions.filter((item) => item.datasetId === datasetId && !persistedIds.has(item.id));
    return [...drafts, ...persistedSessions];
  }, [datasetId, newSessions, persistedSessions]);
  const visibleIds = useMemo(() => new Set(visibleSessions.map((session) => session.id)), [visibleSessions]);
  const selectedIds = useMemo(() => new Set([...selected].filter((id) => visibleIds.has(id))), [selected, visibleIds]);

  if (datasetId !== trackedDatasetId) {
    setTrackedDatasetId(datasetId);
    setSelecting(false);
    setSelected(new Set());
  }

  const datasetOptions = useMemo(() => {
    const options = datasets.map((dataset) => ({ value: String(dataset.id), label: dataset.name }));
    if (datasetId && datasetName && !datasets.some((dataset) => dataset.id === datasetId)) {
      options.unshift({ value: String(datasetId), label: datasetName });
    }
    return options;
  }, [datasetId, datasetName, datasets]);
  const matchedSession = sessionId ? sessions.find((item) => item.id === sessionId) : undefined;
  const matchedName = matchedSession ? matchedSession.title || '新会话' : '';

  useEffect(() => {
    const rows = sessionResult?.data;
    if (!rows) return;
    dropPersistedNewSessions(rows.map((item) => item.id));
  }, [dropPersistedNewSessions, sessionResult?.data]);

  useEffect(() => {
    if (isNew) {
      const draft = newSessions.find((item) => item.id === sessionId && item.isNew);
      if (!draft) return;
      const name = draft.title.trim() || '新会话';
      if (sessionName !== name) setSessionName(name);
      return;
    }
    if (!matchedName || matchedName === sessionName) return;
    setSessionName(matchedName);
  }, [isNew, matchedName, newSessions, sessionId, sessionName, setSessionName]);

  useEffect(() => {
    setHasEmptySession(newSessions.some((item) => item.isNew && item.datasetId === datasetId));
  }, [datasetId, newSessions, setHasEmptySession]);

  useEffect(() => {
    if (datasets.length === 0) return;
    if (!datasetId) {
      const first = datasets[0];
      if (!first) return;
      setDataset(first.id, first.name, true);
      return;
    }
    if (datasetName) return;
    const matched = datasets.find((item) => item.id === datasetId);
    if (!matched) return;
    setDataset(datasetId, matched.name, true);
  }, [datasetId, datasetName, datasets, setDataset]);

  function selectDataset(id: string) {
    const name = datasets.find((item) => item.id === id)?.name;
    if (!name) return;
    setDataset(id, name);
    setSession();
  }

  function selectSession(id: string) {
    const draft = newSessions.find((item) => item.id === id && item.isNew);
    if (draft) {
      setSessionName(draft.title || '新会话');
      setDatasetId(draft.datasetId);
      setSession(id, true);
      return;
    }
    const found = sessions.find((item) => item.id === id);
    if (found) {
      setSessionName(found.title || '新会话');
      setDatasetId(found.datasetId);
      setSession(id, false);
      return;
    }
    const pending = newSessions.find((item) => item.id === id);
    if (pending) setSessionName(pending.title || '新会话');
    setSession(id, false);
  }

  function createAndSelect() {
    if (!datasetId) return;
    const top = visibleSessions[0];
    if (top?.isNew) {
      selectSession(top.id);
      return;
    }
    const tempId = generatesessionId();
    // 虚假会话只进侧边栏数组，第一条消息发出时再写入数据库。
    addNewSession({
      id: tempId,
      datasetId,
      title: '',
      status: 1,
      isNew: true,
    });
    setSessionName('新会话');
    setSession(tempId, true);
  }

  async function deleteSessions(ids: string[]) {
    const unique = [...new Set(ids)];
    if (unique.length === 0 || !datasetId) return true;
    const localIds = unique.filter((id) => newSessions.some((item) => item.id === id));
    const draftOnlyIds = localIds.filter((id) => newSessions.some((item) => item.id === id && item.isNew));
    for (const id of localIds) removeNewSession(id);
    if (sessionId != null && draftOnlyIds.includes(sessionId)) {
      setSession();
      setSessionName('');
    }
    const persistedIds = unique.filter((id) => !draftOnlyIds.includes(id));
    if (persistedIds.length === 0) return true;
    const results = await Promise.allSettled(persistedIds.map((id) => deleteSession(id).then(() => id)));
    const removed = results.flatMap((item) => (item.status === 'fulfilled' ? [item.value] : []));
    if (removed.length > 0) {
      const removedSet = new Set(removed);
      if (sessionId != null && removedSet.has(sessionId)) setSession();
    }
    return removed.length === persistedIds.length;
  }

  async function renameOne(session: SidebarSession, title: string) {
    if (session.isNew) {
      renameNewSession(session.id, title);
      if (session.id === sessionId) setSessionName(title);
      return;
    }
    if (newSessions.some((item) => item.id === session.id)) renameNewSession(session.id, title);
    await renameSession({ sessionId: session.id, body: { title } });
    if (session.id === sessionId) setSessionName(title);
  }

  function toggleSelected(id: string) {
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function exitSelecting() {
    setSelecting(false);
    setSelected(new Set());
  }

  const allSelected = visibleSessions.length > 0 && selectedIds.size === visibleSessions.length;

  function toggleSelectAll() {
    setSelected(allSelected ? new Set() : new Set(visibleSessions.map((session) => session.id)));
  }

  async function confirmDelete() {
    if (pendingIds.length === 0 || deleting) return;
    const ids = pendingIds;
    setDeleting(true);
    const removedAll = await deleteSessions(ids).finally(() => setDeleting(false));
    setPendingIds([]);
    if (!removedAll) return;
    setSelected(new Set());
    setSelecting(false);
  }

  const pendingSession = visibleSessions.find((session) => session.id === pendingIds[0]);
  const pendingMessage =
    pendingIds.length > 1
      ? `确定删除选中的 ${pendingIds.length} 个会话吗？会话中的消息会一并删除。`
      : `确定删除「${pendingSession?.title || '新会话'}」吗？会话中的消息会一并删除。`;

  if (!isOpen) return null;

  return (
    <Stack h="100%" w={280} gap={0} style={{ flexShrink: 0 }}>
      <Stack p="sm" gap="sm">
        <Select
          placeholder="选择知识库"
          allowDeselect={false}
          nothingFoundMessage="请先在知识库页创建"
          data={datasetOptions}
          value={datasetId ? String(datasetId) : null}
          onChange={(value) => {
            if (value) selectDataset(value);
          }}
        />
        <Group justify="space-between" gap={4}>
          <ActionIcon
            variant="subtle"
            color="gray"
            aria-label="新建会话"
            disabled={!datasetId}
            onClick={createAndSelect}
          >
            <Plus size={16} />
          </ActionIcon>
          {visibleSessions.length > 0 && (
            <Group gap={4}>
              {selecting && (
                <>
                  <ActionIcon
                    variant={allSelected ? 'light' : 'subtle'}
                    color="gray"
                    aria-label={allSelected ? '取消全选' : '全选'}
                    aria-pressed={allSelected}
                    disabled={deleting}
                    onClick={toggleSelectAll}
                  >
                    <CheckCheck size={16} />
                  </ActionIcon>
                  <ActionIcon
                    variant="subtle"
                    color="red"
                    aria-label="删除所选"
                    disabled={selectedIds.size === 0 || deleting}
                    onClick={() => setPendingIds([...selectedIds])}
                  >
                    <Trash2 size={16} />
                  </ActionIcon>
                </>
              )}
              <ActionIcon
                variant={selecting ? 'light' : 'subtle'}
                color="gray"
                aria-label={selecting ? '退出多选' : '多选'}
                aria-pressed={selecting}
                onClick={() => {
                  if (selecting) exitSelecting();
                  else setSelecting(true);
                }}
              >
                <ListChecks size={16} />
              </ActionIcon>
            </Group>
          )}
        </Group>
      </Stack>
      <ScrollArea flex={1} px="xs" style={{ '--scrollarea-scrollbar-size': '8px' }}>
        {sessionsPending ? (
          <RagFluxSkeleton variant="sessions" label="会话加载中" />
        ) : (
          <>
            {visibleSessions.length === 0 && <RagFluxEmptyState description="暂无会话，发送问题即自动创建" />}
            {visibleSessions.map((session) => (
              <SessionItem
                key={session.id}
                session={session}
                selecting={selecting}
                selected={selectedIds.has(session.id)}
                active={!selecting && session.id === sessionId}
                onSelect={() => selectSession(session.id)}
                onToggleSelected={() => toggleSelected(session.id)}
                onDelete={() => setPendingIds([session.id])}
                onRename={(title) => renameOne(session, title)}
              />
            ))}
          </>
        )}
      </ScrollArea>
      <ConfirmModal
        open={pendingIds.length > 0}
        title="删除会话"
        message={pendingMessage}
        confirmText="删除"
        danger
        onCancel={() => {
          if (!deleting) setPendingIds([]);
        }}
        onConfirm={() => confirmDelete()}
      />
    </Stack>
  );
}
