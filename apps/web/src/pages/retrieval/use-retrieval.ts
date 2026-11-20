import type { RetrievalHit } from '@ragflux/shared/retrieval';
import { schemaResolver, useForm } from '@mantine/form';
import { useState } from 'react';
import { useRetrievalTest } from '@/hooks/use-retrieval-request';
import { retrievalSchema } from '@/pages/retrieval/schemas';

export function useRetrieval(datasetId: string, datasetName = '') {
  const { loading: searching, testRetrieval } = useRetrievalTest();
  const title = datasetName;
  const form = useForm({
    mode: 'controlled',
    initialValues: { query: '', topK: 6 },
    validate: schemaResolver(retrievalSchema, { sync: true }),
  });
  const [hits, setHits] = useState<RetrievalHit[]>([]);
  const [searched, setSearched] = useState(false);
  const [expanded, setExpanded] = useState<Set<string>>(new Set());

  const run = form.onSubmit(async (value) => {
    const parsed = retrievalSchema.parse(value);
    const result = await testRetrieval({ datasetId, query: parsed.query, topK: parsed.topK });
    setHits(result.data ?? []);
    setSearched(true);
  });

  function toggle(chunkId: string) {
    setExpanded((current) => {
      const next = new Set(current);
      if (next.has(chunkId)) next.delete(chunkId);
      else next.add(chunkId);
      return next;
    });
  }

  return {
    datasetId,
    title,
    query: form.values.query,
    form,
    hits,
    searching,
    searched,
    expanded,
    run,
    toggle,
  };
}

export type RetrievalTestProps = ReturnType<typeof useRetrieval>;
