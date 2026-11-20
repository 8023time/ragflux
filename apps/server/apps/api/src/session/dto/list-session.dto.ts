import { IsOptional, Matches } from 'class-validator';
import { businessIdPattern } from '@libs/shared/common';
import type { ListSessionsRequest } from '@ragflux/shared/session';

export class ListSessionDto implements ListSessionsRequest {
  @IsOptional()
  @Matches(businessIdPattern, { message: '知识库不正确' })
  datasetId?: string;
}
