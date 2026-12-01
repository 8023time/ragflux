import { useParams } from 'react-router';

export function useGetDocumentParams() {
  const { documentId } = useParams();

  return {
    documentId: documentId || undefined,
  };
}
