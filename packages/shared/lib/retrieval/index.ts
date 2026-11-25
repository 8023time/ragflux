/** 检索测试请求。 */
export interface RetrievalTestRequest {
  datasetId: string;
  query: string;
  topK?: number;
}

/** 检索命中的分块。定位字段用于引用溯源，前端可据此跳转到具体分块。 */
export interface RetrievalHit {
  chunkId: string;
  documentId: string;
  documentName: string;
  content: string;
  score: number;
  pageNumber: number;
  elementType: string;
  chunkIndex: number;
}
