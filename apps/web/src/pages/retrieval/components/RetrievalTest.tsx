import {
  Anchor,
  Breadcrumbs,
  Button,
  Group,
  Paper,
  Progress,
  ScrollArea,
  Slider,
  Stack,
  Text,
  TextInput,
} from '@mantine/core';
import { Search } from 'lucide-react';
import { Link } from 'react-router';
import type { RetrievalTestProps } from '@/pages/retrieval/use-retrieval';
import { routePaths } from '@/routes';

export function RetrievalTest({
  datasetId,
  title,
  query,
  form,
  hits,
  searching,
  searched,
  expanded,
  run,
  toggle,
}: RetrievalTestProps) {
  return (
    <Stack h="100%" gap={0}>
      <Group px="xl" py="md">
        <Breadcrumbs>
          <Anchor component={Link} to={routePaths.dataset(datasetId)} size="sm">
            {title || '文档'}
          </Anchor>
          <Text size="sm" fw={500}>
            检索测试
          </Text>
        </Breadcrumbs>
      </Group>
      <ScrollArea flex={1} px="xl" pb="xl">
        <Stack gap="md">
          <Paper withBorder p="lg" component="form" onSubmit={(event) => run(event)}>
            <Group align="flex-end" wrap="nowrap">
              <TextInput
                placeholder="输入测试问题，只召回分块，不调用大模型"
                style={{ flex: 1 }}
                {...form.getInputProps('query')}
              />
              <Button type="submit" disabled={searching || !query.trim()} leftSection={<Search size={16} />}>
                {searching ? '检索中...' : '检索'}
              </Button>
            </Group>
            <Slider
              mt="md"
              label={(value) => `TopK ${value}`}
              min={1}
              max={20}
              maw={280}
              value={form.values.topK}
              onChange={(value) => form.setFieldValue('topK', value)}
            />
            <Text mt="sm" size="xs" c="dimmed">
              仅召回已启用的文档分块
            </Text>
          </Paper>
          {searched && hits.length === 0 ? (
            <Paper withBorder py="xl" ta="center">
              <Text c="dimmed" size="sm">
                无命中分块
              </Text>
            </Paper>
          ) : null}
          {hits.map((hit) => {
            const open = expanded.has(hit.chunkId);
            const color = hit.score >= 0.6 ? 'green' : hit.score >= 0.4 ? 'blue' : 'gray';
            return (
              <Paper key={hit.chunkId} withBorder p="md">
                <Group justify="space-between" gap="sm">
                  <Text size="sm" fw={700} c={color} ff="monospace">
                    {hit.score.toFixed(3)}
                  </Text>
                  <Text size="xs" c="dimmed" truncate flex={1}>
                    {hit.documentName}
                  </Text>
                  <Text size="xs" c="dimmed">
                    chunk #{hit.chunkId}
                  </Text>
                </Group>
                <Progress mt={6} value={Math.min(100, hit.score * 100)} color={color} size="xs" />
                <Text
                  mt="sm"
                  size="sm"
                  lineClamp={open ? undefined : 3}
                  style={{ cursor: 'pointer', whiteSpace: 'pre-wrap' }}
                  onClick={() => toggle(hit.chunkId)}
                >
                  {hit.content}
                </Text>
              </Paper>
            );
          })}
        </Stack>
      </ScrollArea>
    </Stack>
  );
}
