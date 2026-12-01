import type { RetrievalTestRequest } from '@ragflux/shared/retrieval';
import { useQuery } from '@tanstack/react-query';
import retrievalService from '@/services/retrieval-service';

const enum RetrievalApiAction {
  FetchRetrievalPage = 'fetchRetrievalPage',
}

export function useFetchRetrievalPage(body: RetrievalTestRequest | null, enabled = true, searchId = 0) {
  const { data, isPending, isFetching, isError, isFetched } = useQuery({
    queryKey: [RetrievalApiAction.FetchRetrievalPage, searchId, body],
    queryFn: () => retrievalService.test(body as RetrievalTestRequest),
    enabled: enabled && body !== null,
  });

  return { data, loading: isPending, fetching: isFetching, isError, fetched: isFetched };
}
