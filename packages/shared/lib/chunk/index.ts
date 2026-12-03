/** 分页查询文档分块。页码从 1 开始，省略时由服务端使用默认页。 */
export interface ListChunkRequest {
  page?: number;
  pageSize?: number;
}

/** 修改分块内容或启用状态，不会重新切分文档。 */
export interface UpdateChunkRequest {
  content?: string;
  enabled?: boolean;
}

/** 批量启用或禁用分块。 */
export interface BatchUpdateChunkRequest {
  chunkIds: string[];
  enabled: boolean;
}

/** 分块在文档里的一个定位矩形。数组顺序是 [页码, 左, 右, 上, 下]，页码从 1 开始，坐标归一化到 0 到 1。 */
export type ChunkPosition = [page: number, left: number, right: number, top: number, bottom: number];

/** 文档分块视图。只包含列表展示和编辑用到的字段。 */
export interface ChunkView {
  id: string;
  chunkIndex: number;
  content: string;
  tokenNum: number;
  elementType: string;
  pageNumber: number;
  /** 分块在文档里的定位矩形列表，用于前端高亮所在区域。 */
  positions: ChunkPosition[];
  enabled: boolean;
}

/** 文档分块分页结果。 */
export interface ChunkPage {
  items: ChunkView[];
  total: number;
  page: number;
  pageSize: number;
}
