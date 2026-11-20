import { useParams } from 'react-router';

/** 读取分块页参数：路径里的文档编号。 */
export function useGetChunkParams() {
  const { documentId } = useParams();

  return {
    documentId: documentId || undefined,
  };
}
