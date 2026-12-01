import { IsInt, IsNotEmpty, IsNumber, IsOptional, IsString, Matches, Max, MaxLength, Min } from 'class-validator';
import { businessIdPattern } from '@libs/shared/common';
import type { RetrievalTestRequest } from '@ragflux/shared/retrieval';

export class RetrievalTestDto implements RetrievalTestRequest {
  @Matches(businessIdPattern, { message: '知识库不正确' })
  datasetId!: string;

  @IsString({ message: '请输入问题' })
  @IsNotEmpty({ message: '请输入问题' })
  @MaxLength(2000, { message: '问题过长' })
  query!: string;

  @IsOptional()
  @IsInt({ message: '返回条数不正确' })
  @Min(1, { message: '返回条数不正确' })
  @Max(100, { message: '返回条数不正确' })
  topK?: number;

  @IsOptional()
  @IsNumber({}, { message: '向量权重不正确' })
  @Min(0, { message: '向量权重不正确' })
  @Max(1, { message: '向量权重不正确' })
  vectorWeight?: number;

  @IsOptional()
  @IsNumber({}, { message: '相似度阈值不正确' })
  @Min(0, { message: '相似度阈值不正确' })
  @Max(1, { message: '相似度阈值不正确' })
  similarityThreshold?: number;

  @IsOptional()
  @IsInt({ message: '页码不正确' })
  @Min(1, { message: '页码不正确' })
  page?: number;

  @IsOptional()
  @IsInt({ message: '每页条数不正确' })
  @Min(1, { message: '每页条数不正确' })
  @Max(20, { message: '每页条数不正确' })
  pageSize?: number;
}
