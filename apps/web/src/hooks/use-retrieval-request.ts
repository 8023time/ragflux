import type { RetrievalTestRequest } from '@ragflux/shared/retrieval';
import { useMutation } from '@tanstack/react-query';
import retrievalService from '@/services/retrieval-service';

const enum RetrievalApiAction {
  TestRetrieval = 'testRetrieval',
}

export function useRetrievalTest() {
  const { data, isPending, mutateAsync } = useMutation({
    mutationKey: [RetrievalApiAction.TestRetrieval],
    mutationFn: (body: RetrievalTestRequest) => retrievalService.test(body),
  });

  return { data, loading: isPending, testRetrieval: mutateAsync };
}
