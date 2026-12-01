/** 检索测试请求。先按条件召回，再按页返回。页码从 1 开始。 */
export interface RetrievalTestRequest {
  datasetId: string;
  query: string;
  /** 本次最多召回的分块数。 */
  topK?: number;
  /** 向量分数权重，其余权重给关键词。1 表示只使用向量。 */
  vectorWeight?: number;
  /** 低于该分数的分块不返回。 */
  similarityThreshold?: number;
  page?: number;
  pageSize?: number;
}

/** 检索测试的分页结果。 */
export interface RetrievalTestPage {
  items: RetrievalHit[];
  total: number;
  page: number;
  pageSize: number;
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
