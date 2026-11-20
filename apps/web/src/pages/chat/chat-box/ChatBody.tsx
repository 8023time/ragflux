import type { CitationView, MessageView } from '@ragflux/shared/session';
import { schemaResolver, useForm } from '@mantine/form';
import { ActionIcon, Avatar, Badge, Box, Group, Paper, Stack, Text, Textarea, Title } from '@mantine/core';
import { ArrowUp, Bot, Square, UserRound } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Virtuoso } from 'react-virtuoso';
import { z } from 'zod';
import message from '@/components/ui/message';
import { MessageType } from '@/constants/chat';
import {
  useCreateSession,
  useFetchSessionMessages,
  useReloadSessionList,
  useStreamChat,
} from '@/hooks/use-chat-request';
import { useChatSession } from '@/pages/chat/contexts/ChatSessionContext';
import { useChatUrlParams, useGetChatSearchParams } from '@/hooks/use-chat-params';
import { renderAssistantMarkdown } from '@/utils/markdown';
import { showRequestError } from '@/utils/request';

interface PanelMessage {
  id: string;
  role: string;
  content: string;
  citations?: CitationView[];
}

interface CitationHover {
  messageId: string;
  position: number;
  top: number;
  left: number;
}

const chatMessageSchema = z.object({
  content: z.string().trim().min(1),
});

function toPanel(item: MessageView): PanelMessage {
  return {
    id: String(item.id),
    role: item.role,
    content: item.content,
    citations: item.citations,
  };
}

export function ChatBody() {
  const { datasetId, datasetName, sessionId, isNew } = useGetChatSearchParams();
  const { setSessionId, setIsNew } = useChatUrlParams();
  const { hasEmptySession, setSessionName, removeNewSession } = useChatSession();
  const reloadSessions = useReloadSessionList();
  const { createSession } = useCreateSession();
  const { data: messagesResult } = useFetchSessionMessages();
  const { streamChat } = useStreamChat();
  const [messages, setMessages] = useState<PanelMessage[]>([]);
  const form = useForm({
    mode: 'controlled',
    initialValues: { content: '' },
    validate: schemaResolver(chatMessageSchema, { sync: true }),
  });
  const [streaming, setStreaming] = useState(false);
  const [hover, setHover] = useState<CitationHover | null>(null);
  const [messageSessionId, setMessageSessionId] = useState(sessionId);
  const [keepMessages, setKeepMessages] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const streamingSessionRef = useRef<string | null>(null);

  if (sessionId !== messageSessionId) {
    setMessageSessionId(sessionId);
    if (keepMessages) setKeepMessages(false);
    else setMessages([]);
  }

  const canSend = Boolean(datasetId) && !streaming;
  const started = messages.length > 0;
  const streamingId = streaming ? messages.at(-1)?.id : undefined;
  const citation = hover
    ? messages.find((item) => item.id === hover.messageId)?.citations?.find((item) => item.position === hover.position)
    : null;

  useEffect(() => {
    if (streamingSessionRef.current && sessionId === streamingSessionRef.current) return;
    if (streamingSessionRef.current && sessionId !== streamingSessionRef.current) {
      streamingSessionRef.current = null;
    }
    abortRef.current?.abort();
    abortRef.current = null;
  }, [sessionId]);

  useEffect(() => {
    // 刚用正式编号替换临时编号时，本地消息还在生成，不要按查询结果覆盖。
    if (streamingSessionRef.current && sessionId === streamingSessionRef.current) return;
    if (!sessionId || isNew || !messagesResult?.data) return;
    setMessages(messagesResult.data.map(toPanel));
  }, [isNew, messagesResult, sessionId]);

  const send = form.onSubmit(async (values) => {
    if (streaming || !datasetId) return;
    if (!sessionId && hasEmptySession) {
      message.error('请先完成当前空会话，再新建会话');
      return;
    }
    const { content } = chatMessageSchema.parse(values);
    form.reset();
    let currentId = sessionId;
    try {
      if (!currentId || isNew) {
        const draftId = isNew ? currentId : undefined;
        const title = content.slice(0, 40);
        const created = await createSession({ datasetId, title });
        if (!created.data) return;
        if (draftId) removeNewSession(draftId);
        setSessionName(created.data.title || '新会话');
        currentId = created.data.id;
        setKeepMessages(true);
        streamingSessionRef.current = currentId;
        setSessionId(currentId, true);
        setIsNew(false, true);
      }
      const assistantId = `a-${Date.now()}`;
      setMessages((current) => [
        ...current,
        { id: `u-${Date.now()}`, role: MessageType.User, content },
        { id: assistantId, role: MessageType.Assistant, content: '' },
      ]);
      setStreaming(true);
      const controller = new AbortController();
      abortRef.current = controller;
      await streamChat({
        body: { sessionId: currentId, content },
        handlers: {
          signal: controller.signal,
          onEvent: (event) => {
            if (event.type === 'delta') {
              setMessages((current) =>
                current.map((item) =>
                  item.id === assistantId ? { ...item, content: item.content + event.content } : item,
                ),
              );
            }
            if (event.type === 'done') {
              setMessages((current) =>
                current.map((item) =>
                  item.id === assistantId ? { ...item, id: String(event.messageId), citations: event.citations } : item,
                ),
              );
            }
            if (event.type === 'error') {
              setMessages((current) =>
                current.map((item) =>
                  item.id === assistantId
                    ? {
                        ...item,
                        content: item.content ? `${item.content}\n\n⚠ ${event.message}` : `⚠ ${event.message}`,
                      }
                    : item,
                ),
              );
            }
          },
        },
      });
    } catch (error) {
      if (!(error instanceof DOMException && error.name === 'AbortError')) {
        showRequestError(error, '回答失败');
      }
    } finally {
      setStreaming(false);
      abortRef.current = null;
      reloadSessions();
    }
  });

  function stop() {
    abortRef.current?.abort();
  }

  return (
    <Stack flex={1} gap={0} mih={0}>
      <Box flex={1} mih={0}>
        {started ? (
          <Virtuoso
            key={messages[0]?.id}
            style={{ height: '100%' }}
            data={messages}
            computeItemKey={(_index, item) => item.id}
            defaultItemHeight={96}
            increaseViewportBy={400}
            followOutput="auto"
            initialTopMostItemIndex={{ index: 'LAST', align: 'end' }}
            isScrolling={(scrolling) => {
              if (scrolling) setHover(null);
            }}
            itemContent={(index, item) => {
              const mine = item.role === MessageType.User;
              return (
                <Box px="lg" pt={index === 0 ? 'lg' : 0} pb="lg">
                  <Group align="flex-start" justify={mine ? 'flex-end' : 'flex-start'} wrap="nowrap">
                    {mine ? null : (
                      <Avatar color="violet" radius="xl">
                        <Bot size={16} />
                      </Avatar>
                    )}
                    <Stack gap={6} flex={1} miw={0} align={mine ? 'flex-end' : 'flex-start'}>
                      <Text size="xs" fw={600} c="dimmed">
                        {mine ? '你' : 'Ragflux 助手'}
                      </Text>
                      {mine ? (
                        <Paper radius="xl" px="lg" py="md" bg="var(--mantine-color-blue-light)">
                          <Text size="sm">{item.content}</Text>
                        </Paper>
                      ) : (
                        <Box
                          onMouseOver={(event) => {
                            const target = event.target instanceof Element ? event.target.closest('.cite-ref') : null;
                            if (!(target instanceof HTMLElement)) return;
                            const position = Number(target.dataset.cite);
                            const rect = target.getBoundingClientRect();
                            setHover({ messageId: item.id, position, top: rect.bottom + 8, left: rect.left });
                          }}
                          onMouseLeave={() => setHover(null)}
                        >
                          <Box
                            className={`md-body${item.id === streamingId ? ' is-streaming' : ''}`}
                            dangerouslySetInnerHTML={{
                              __html: renderAssistantMarkdown(
                                item.content,
                                item.citations?.map((cite) => cite.position) ?? [],
                              ),
                            }}
                          />
                          {item.citations && item.citations.length > 0 ? (
                            <Group gap={6} mt="xs">
                              <Text size="xs" c="dimmed">
                                来源：
                              </Text>
                              {item.citations.map((cite) => (
                                <Badge
                                  key={cite.position}
                                  component="button"
                                  type="button"
                                  variant="outline"
                                  color="gray"
                                  className="cite-ref"
                                  data-cite={cite.position}
                                  style={{ cursor: 'pointer' }}
                                >
                                  [{cite.position}] {cite.chunkId}
                                </Badge>
                              ))}
                            </Group>
                          ) : null}
                        </Box>
                      )}
                    </Stack>
                    {mine ? (
                      <Avatar color="blue" radius="xl">
                        <UserRound size={16} />
                      </Avatar>
                    ) : null}
                  </Group>
                </Box>
              );
            }}
          />
        ) : (
          <Stack h="100%" justify="center" align="center" px="lg" gap={4}>
            <Title order={2}>向「{datasetName || '知识库'}」提问</Title>
            <Text c="dimmed" size="sm">
              基于向量检索增强生成，答案附引用溯源
            </Text>
          </Stack>
        )}
      </Box>
      <Group
        align="flex-end"
        wrap="nowrap"
        gap="sm"
        px="lg"
        pb="lg"
        pt="xs"
        component="form"
        onSubmit={(event) => {
          event.preventDefault();
          send();
        }}
      >
        <Textarea
          autosize
          minRows={1}
          maxRows={6}
          disabled={!canSend && !streaming}
          placeholder="输入问题，Enter 发送，Shift+Enter 换行"
          style={{ flex: 1 }}
          {...form.getInputProps('content', { withError: false })}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.shiftKey) {
              event.preventDefault();
              if (canSend && form.values.content.trim()) send();
            }
          }}
        />
        {streaming ? (
          <ActionIcon type="button" size="lg" radius="xl" aria-label="停止生成" onClick={stop}>
            <Square size={14} fill="currentColor" />
          </ActionIcon>
        ) : (
          <ActionIcon
            size="lg"
            radius="xl"
            aria-label="发送"
            type="submit"
            disabled={!form.values.content.trim() || !canSend}
          >
            <ArrowUp size={16} />
          </ActionIcon>
        )}
      </Group>
      {hover && citation ? (
        <Paper
          withBorder
          shadow="md"
          p="sm"
          style={{ position: 'fixed', top: hover.top, left: hover.left, zIndex: 50, maxWidth: 384 }}
        >
          <Text size="sm" fw={500}>
            [{citation.position}] {citation.chunkId}
          </Text>
          <Text size="xs" c="dimmed">
            相似度 {citation.score.toFixed(3)}
          </Text>
        </Paper>
      ) : null}
    </Stack>
  );
}
