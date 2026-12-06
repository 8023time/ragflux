import type { CitationView } from '@ragflux/shared/session';
import { Button, Badge, Box, Group, Paper, ScrollArea, Stack, Text, Typography } from '@mantine/core';
import { Check, Copy } from 'lucide-react';
import { memo, useMemo, useState } from 'react';
import { Link } from 'react-router';
import { Virtuoso } from 'react-virtuoso';
import { MessageInput } from '@/components/message-input';
import { RagFluxAvatar } from '@/components/RagFluxAvatar';
import { RagFluxSkeleton } from '@/components/RagFluxSkeleton';
import { RagFluxEmptyState } from '@/components/RagFluxState';
import message from '@/components/ui/message';
import { MessageType } from '@/constants/chat';
import { useGetChatSearchParams } from '@/hooks/use-chat-params';
import { useChatBody } from '../hooks/use-chat-body';
import { useCopy } from '../hooks/use-copy';
import { routePaths } from '@/routes';
import { cn } from '@/utils/class-name';
import { renderAssistantMarkdown, renderMarkdown } from '@/utils/markdown';

const copyIconColor = 'var(--mantine-color-gray-6)';

function escapeCopyText(content: string) {
  return content.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}

/** 用户输入按原样换行、保留连续空格，避免粘贴后挤成一行。 */
function userMessageHtml(content: string) {
  const lines = escapeCopyText(content)
    .replaceAll('\r\n', '\n')
    .replaceAll('\r', '\n')
    .replaceAll('\t', '    ')
    .split('\n');
  const html = lines
    .map((line) => line.replace(/ {2,}/g, (spaces) => '&nbsp;'.repeat(spaces.length)).replace(/^ /g, '&nbsp;'))
    .join('<br>');
  return `<div>${html}</div>`;
}

function MessageCopy({ text, mine }: { text: string; mine: boolean }) {
  const { copy, copied } = useCopy();

  const handleCopy = async () => {
    if (copied) return;
    const html = mine ? userMessageHtml(text) : renderMarkdown(text);
    const success = await copy(text, html);
    if (!success) message.error('复制失败');
  };

  return (
    <Button
      type="button"
      variant="subtle"
      color="gray"
      size="compact-sm"
      w={28}
      h={28}
      p={0}
      onClick={handleCopy}
      aria-label="复制消息"
      className={cn(
        'opacity-0 transition-opacity duration-150',
        'group-hover:opacity-100',
        'group-focus-within:opacity-100',
      )}
      style={{ color: copyIconColor }}
    >
      {copied ? <Check color={copyIconColor} size={16} /> : <Copy color={copyIconColor} size={16} />}
    </Button>
  );
}

interface CitationHover {
  messageId: string;
  position: number;
  top: number;
  left: number;
}

function citationLabel(cite: CitationView): string {
  const name = cite.documentName || cite.chunkId;
  return cite.pageNumber > 0 ? `${name} · 第 ${cite.pageNumber} 页` : name;
}

function citationTarget(cite: CitationView): string | undefined {
  if (!cite.documentId) return undefined;
  const params = new URLSearchParams({ chunk: cite.chunkId, index: String(cite.chunkIndex) });
  return `${routePaths.DocumentChunks(cite.documentId)}?${params.toString()}`;
}

/**
 * 助手消息的 Markdown 渲染结果按内容缓存。
 * 流式期间每个 delta、鼠标悬停引用角标都会触发 ChatBody 重渲染，历史消息的
 * content/citations 不变，用 memo + useMemo 避免反复 parse + sanitize + 表格 DOM 处理。
 */
const AssistantMarkdown = memo(function AssistantMarkdown({
  content,
  citations,
  streaming,
}: {
  content: string;
  citations?: CitationView[];
  streaming: boolean;
}) {
  const html = useMemo(
    () => renderAssistantMarkdown(content, citations?.map((cite) => cite.position) ?? []),
    [content, citations],
  );
  return (
    <Typography className={cn('md-body', streaming && 'is-streaming')} dangerouslySetInnerHTML={{ __html: html }} />
  );
});

export function ChatBody() {
  const { datasetName } = useGetChatSearchParams();
  const { messages, streaming, canSend, started, historyLoading, streamingId, listKey, send, stop } = useChatBody();
  const [hover, setHover] = useState<CitationHover | null>(null);
  const [scrollParent, setScrollParent] = useState<HTMLDivElement | null>(null);

  const citation = hover
    ? messages.find((item) => item.id === hover.messageId)?.citations?.find((item) => item.position === hover.position)
    : null;

  return (
    <Stack flex={1} gap={0} mih={0}>
      <Box flex={1} mih={0}>
        {historyLoading ? (
          <RagFluxSkeleton variant="messages" label="会话加载中" />
        ) : started ? (
          <ScrollArea
            h="100%"
            viewportRef={setScrollParent}
            scrollbars="y"
            scrollbarSize={8}
            styles={{ content: { display: 'block', width: '100%' } }}
          >
            {scrollParent && (
              <Virtuoso
                key={listKey}
                customScrollParent={scrollParent}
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
                    <Box className="group" px="lg" pt={index === 0 ? 'lg' : 0} pb="lg">
                      <Group align="flex-start" justify={mine ? 'flex-end' : 'flex-start'} wrap="nowrap">
                        {!mine && <RagFluxAvatar isBot size="md" />}

                        <Stack gap={6} flex={1} miw={0} align={mine ? 'flex-end' : 'flex-start'}>
                          <Text size="xs" fw={600} c="dimmed">
                            {!mine && 'Ragflux 助手'}
                          </Text>
                          {mine ? (
                            <Paper radius="xl" px="lg" py="md" bg="var(--mantine-color-blue-light)">
                              <Text size="sm" className="whitespace-pre-wrap wrap-break-word">
                                {item.content}
                              </Text>
                            </Paper>
                          ) : (
                            <Box
                              onMouseOver={(event) => {
                                const target =
                                  event.target instanceof Element ? event.target.closest('.cite-ref') : null;
                                if (!(target instanceof HTMLElement)) return;
                                const position = Number(target.dataset.cite);
                                const rect = target.getBoundingClientRect();
                                setHover({ messageId: item.id, position, top: rect.bottom + 8, left: rect.left });
                              }}
                              onMouseLeave={() => setHover(null)}
                            >
                              <AssistantMarkdown
                                content={item.content}
                                citations={item.citations}
                                streaming={item.id === streamingId}
                              />
                              {item.citations && item.citations.length > 0 && (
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
                              )}
                            </Box>
                          )}
                          {item.content.trim() && <MessageCopy text={item.content} mine={mine} />}
                        </Stack>

                        {mine && <RagFluxAvatar size="md" />}
                      </Group>
                    </Box>
                  );
                }}
              />
            )}
          </ScrollArea>
        ) : (
          <Stack align="center" justify="center" mih="100%" gap={12}>
            <RagFluxEmptyState description={`向「${datasetName || '知识库'}」提问`} />
          </Stack>
        )}
      </Box>

      <Box px="lg" pb="lg" pt="xs">
        <MessageInput streaming={streaming} canSend={canSend} onSend={send} onStop={stop} />
      </Box>

      {hover && citation && (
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
      )}
    </Stack>
  );
}
