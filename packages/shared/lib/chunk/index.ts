/** 文档分块视图。只包含列表展示和编辑用到的字段。 */
export interface ChunkView {
  id: string;
  chunkIndex: number;
  content: string;
  tokenNum: number;
  elementType: string;
  pageNumber: number;
  enabled: boolean;
}

/** 修改分块内容或启用状态，不会重新切分文档。 */
export interface UpdateChunkRequest {
  content?: string;
  enabled?: boolean;
}
