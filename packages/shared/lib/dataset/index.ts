/** 分页查询知识库。页码从 1 开始，省略时由服务端使用默认页。 */
export interface ListDatasetRequest {
  page?: number;
  pageSize?: number;
}

/** 创建知识库。模型编号必须属于当前用户，视觉模型编号为空字符串时表示不使用视觉模型。 */
export interface CreateDatasetRequest {
  name: string;
  description?: string;
  chunkStrategy?: string;
  embedModelId?: string | null;
  embedModel?: string;
  visionModelId?: string;
  visionModel?: string;
}

/** 修改知识库配置。模型编号必须属于当前用户。视觉模型编号为空字符串时表示不使用视觉模型。 */
export interface UpdateDatasetRequest {
  name?: string;
  description?: string;
  chunkStrategy?: string;
  embedModelId?: string | null;
  embedModel?: string;
  visionModelId?: string;
  visionModel?: string;
}

/** 创建或更新知识库后返回的编号。展示字段由列表接口提供。 */
export interface DatasetView {
  id: string;
}

/** 单个知识库的配置。更新页用来展示模型与解析模板。 */
export interface DatasetDetail {
  id: string;
  name: string;
  description: string;
  chunkStrategy: string;
  embedModel: string;
  embedModelId: string | null;
  visionModel: string;
  visionModelId: string;
}

/** 知识库列表项。模型与分块配置不在列表中返回。 */
export interface DatasetListItem {
  id: string;
  name: string;
  description: string;
  updatedAt: string;
  documentCount: number;
}

/** 知识库分页结果。 */
export interface DatasetPage {
  items: DatasetListItem[];
  total: number;
  page: number;
  pageSize: number;
}
