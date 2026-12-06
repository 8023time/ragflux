import { schemaResolver, useForm } from '@mantine/form';
import { Box, Center, Flex, Group, Paper, ScrollArea, Slider, Stack, Text, type ScrollAreaProps } from '@mantine/core';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import type { RetrievalHit } from '@ragflux/shared/retrieval';
import { InfoPopover } from '@/components/InfoPopover';
import { RagFluxSkeleton } from '@/components/RagFluxSkeleton';
import { RagFluxEmptyState, RagFluxFailedState } from '@/components/RagFluxState';
import { TablePagination } from '@/components/table-pagination';
import { routePaths } from '@/routes';
import { ChunkCard } from './components/chunk-card';
import { MessageInput } from './components/message-input';
import { useRetrievalList, type RetrievalListQuery } from './hooks/use-retrieval-list';
import { retrievalSchema } from './schemas';

const resultScrollStyles = {
  content: {
    minHeight: '100%',
    display: 'flex',
    flexDirection: 'column',
  },
} satisfies ScrollAreaProps['styles'];

const initialValues = {
  query: '',
  topK: 10,
  vectorWeight: 0.7,
  similarityThreshold: 0.2,
};

export function RetrievalTest() {
  const navigate = useNavigate();
  const form = useForm({
    mode: 'controlled',
    initialValues,
    validate: schemaResolver(retrievalSchema, { sync: true }),
  });
  const [submitted, setSubmitted] = useState<null | { id: number; criteria: RetrievalListQuery }>(null);
  const { page, setPage, pageSize, setPageSize, total, hits, loading, failed, searched } = useRetrievalList(
    submitted?.criteria ?? null,
    submitted?.id ?? 0,
  );
  const run = form.onSubmit((values) => {
    setSubmitted((current) => ({
      id: (current?.id ?? 0) + 1,
      criteria: {
        query: values.query,
        topK: values.topK,
        vectorWeight: values.vectorWeight,
        similarityThreshold: values.similarityThreshold,
      },
    }));
  });
  const similarityName = similarityKind(submitted?.criteria.vectorWeight ?? form.values.vectorWeight);

  const vectorWeight = form.values.vectorWeight;
  const keywordWeight = Math.round((1 - vectorWeight) * 100) / 100;

  return (
    <Flex flex={1} mih={0} gap="md" py="sm" direction={{ base: 'column', md: 'row' }}>
      <Paper
        component="form"
        p="sm"
        w={{ base: '100%', md: 400 }}
        flex={{ base: 1, md: '0 0 400px' }}
        mih={0}
        onSubmit={run}
        style={{ display: 'flex', flexDirection: 'column' }}
      >
        <Text fw={600}>测试设置</Text>
        <Text size="xs" c="dimmed" mt={4}>
          只召回已启用的文档分块。
        </Text>
        <ScrollArea flex={1} mih={0} mt="md" offsetScrollbars>
          <Stack gap="lg" pr="xs">
            <ParameterSlider
              label="相似度阈值"
              info="低于该分数的分块不会出现在右侧结果里。"
              min={0}
              max={1}
              step={0.01}
              value={form.values.similarityThreshold}
              format={(value) => value.toFixed(2)}
              onChange={(value) => form.setFieldValue('similarityThreshold', value)}
            />
            <Stack gap={6}>
              <ParameterSlider
                label="向量相似度权重"
                info="越接近 1 越依赖向量召回，越接近 0 越依赖关键词召回。"
                min={0}
                max={1}
                step={0.01}
                value={vectorWeight}
                format={(value) => value.toFixed(2)}
                onChange={(value) => form.setFieldValue('vectorWeight', value)}
              />
              <Group justify="space-between">
                <Text size="xs" c="dimmed">
                  向量 {vectorWeight.toFixed(2)}
                </Text>
                <Text size="xs" c="dimmed">
                  全文 {keywordWeight.toFixed(2)}
                </Text>
              </Group>
            </Stack>
            <ParameterSlider
              label="Top K"
              info="本次最多召回的分块数。右侧按页查看这些结果。"
              min={1}
              max={100}
              step={1}
              value={form.values.topK}
              format={(value) => String(value)}
              onChange={(value) => form.setFieldValue('topK', value)}
            />
          </Stack>
        </ScrollArea>

        <MessageInput
          onSend={(content) => {
            form.setFieldValue('query', content);
            run();
            return true;
          }}
          className="mt-4"
        />
      </Paper>

      <div aria-hidden="true" className="h-full w-px bg-(--mantine-color-default-border)" />

      <Paper p="sm" flex={1} mih={0} miw={0} style={{ display: 'flex', flexDirection: 'column' }}>
        <Group justify="space-between" mb="sm">
          <Text fw={600}>测试结果</Text>
          <Text size="sm" c="dimmed">
            总共: {searched ? total : 0}
          </Text>
        </Group>
        <ScrollArea flex={1} mih={0} offsetScrollbars styles={resultScrollStyles}>
          {loading ? (
            <RagFluxSkeleton variant="hits" label="检索中" className="pr-2" />
          ) : failed ? (
            <Center flex={1} w="100%">
              <RagFluxFailedState description="检索失败" />
            </Center>
          ) : !searched ? (
            <Center flex={1} w="100%">
              <RagFluxEmptyState description="尚未检索。调整左侧参数后运行。" />
            </Center>
          ) : hits.length === 0 ? (
            <Center flex={1} w="100%">
              <RagFluxEmptyState description="没有达到相似度阈值的分块。" />
            </Center>
          ) : (
            <Stack gap="sm" pr="xs">
              {hits.map((hit) => (
                <ChunkCard
                  key={hit.chunkId}
                  hit={hit}
                  similarityName={similarityName}
                  onOpen={() => navigate(locateChunkPath(hit))}
                />
              ))}
            </Stack>
          )}
        </ScrollArea>

        {searched && total > 0 && (
          <Box pt="sm" component="footer">
            <TablePagination
              total={total}
              page={page}
              pageSize={pageSize}
              pageSizeOptions={[5, 10, 20]}
              onPageChange={setPage}
              onPageSizeChange={(size) => {
                setPageSize(size);
                setPage(1);
              }}
            />
          </Box>
        )}
      </Paper>
    </Flex>
  );
}

function similarityKind(vectorWeight: number) {
  if (vectorWeight >= 0.999) return '向量相似度';
  if (vectorWeight <= 0.001) return '全文相似度';
  return '混合相似度';
}

function locateChunkPath(hit: RetrievalHit) {
  const params = new URLSearchParams({ chunk: hit.chunkId, index: String(hit.chunkIndex) });
  return `${routePaths.DocumentChunks(hit.documentId)}?${params.toString()}`;
}

function ParameterSlider({
  label,
  info,
  min,
  max,
  step,
  value,
  format,
  onChange,
}: {
  label: string;
  info: string;
  min: number;
  max: number;
  step: number;
  value: number;
  format: (value: number) => string;
  onChange: (value: number) => void;
}) {
  return (
    <Stack gap={6}>
      <Group justify="space-between" wrap="nowrap">
        <Group gap={6} wrap="nowrap">
          <Text size="sm">{label}</Text>
          <InfoPopover ariaLabel={`${label}说明`} info={info} />
        </Group>
        <Text size="xs" ff="monospace">
          {format(value)}
        </Text>
      </Group>
      <Slider min={min} max={max} step={step} value={value} onChange={onChange} label={format} />
    </Stack>
  );
}
