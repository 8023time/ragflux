import { Matches } from 'class-validator';
import { businessIdPattern } from '@libs/shared/common';

export class DeleteDatasetDto {
  @Matches(businessIdPattern, { message: '知识库 ID 不正确' })
  datasetId!: string;
}
