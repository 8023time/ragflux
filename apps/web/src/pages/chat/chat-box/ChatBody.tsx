import type { CitationView } from '@ragflux/shared/session';
import { schemaResolver, useForm } from '@mantine/form';
import { ActionIcon, Avatar, Badge, Box, Group, Paper, Stack, Text, Textarea, Title } from '@mantine/core';
import { ArrowUp, Bot, Square, UserRound } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import { Virtuoso } from 'react-virtuoso';
import { z } from 'zod';
import { MessageType } from '@/constants/chat';
import { useGetChatSearchParams } from '@/hooks/use-chat-params';
import { useChatBody } from '@/pages/chat/hooks/use-chat-body';
import { routePaths } from '@/routes';
import { renderAssistantMarkdown } from '@/utils/markdown';

interface CitationHover {
  messageId: string;
  position: number;
  top: number;
  left: number;
}

const chatMessageSchema = z.object({
  content: z.string().trim().min(1),
});

function citationLabel(cite: CitationView): string {
  const name = cite.documentName || cite.chunkId;
  return cite.pageNumber > 0 ? `${name} · 第 ${cite.pageNumber} 页` : name;
}

function citationTarget(cite: CitationView): string | undefined {
  return cite.documentId ? routePaths.documentChunks(cite.documentId) : undefined;
}

export function ChatBody() {
  const { datasetName } = useGetChatSearchParams();
  const { messages, streaming, canSend, started, streamingId, send, stop } = useChatBody();
  const form = useForm({
    mode: 'controlled',
    initialValues: { content: '' },
    validate: schemaResolver(chatMessageSchema, { sync: true }),
  });
  const [hover, setHover] = useState<CitationHover | null>(null);

  const citation = hover
    ? messages.find((item) => item.id === hover.messageId)?.citations?.find((item) => item.position === hover.position)
    : null;

  const submit = form.onSubmit((values) => {
    if (send(values.content)) form.reset();
  });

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
                              {item.citations.map((cite) => {
                                const target = citationTarget(cite);
                                const badge = target ? (
                                  <Badge
                                    key={cite.position}
                                    component={Link}
                                    to={target}
                                    variant="outline"
                                    color="gray"
                                    className="cite-ref"
                                    data-cite={cite.position}
                                    style={{ cursor: 'pointer' }}
                                  >
                                    [{cite.position}] {citationLabel(cite)}
                                  </Badge>
                                ) : (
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
                                    [{cite.position}] {citationLabel(cite)}
                                  </Badge>
                                );
                                return badge;
                              })}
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
          submit();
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
              if (canSend && form.values.content.trim()) {
                if (send(form.values.content)) form.reset();
              }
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
            [{citation.position}] {citation.documentName || citation.chunkId}
            {citation.pageNumber > 0 ? ` · 第 ${citation.pageNumber} 页` : ''}
          </Text>
          <Text size="xs" c="dimmed">
            {citation.elementType && citation.elementType !== 'text' ? `${citation.elementType} · ` : ''}
            相似度 {citation.score.toFixed(3)}
          </Text>
        </Paper>
      ) : null}
    </Stack>
  );
}
