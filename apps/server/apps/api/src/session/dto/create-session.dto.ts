import { IsNotEmpty, IsOptional, IsString, Matches, MaxLength } from 'class-validator';
import { businessIdPattern } from '@libs/shared/common';
import type { CreateSessionRequest } from '@ragflux/shared/session';

export class CreateSessionDto implements CreateSessionRequest {
  @Matches(businessIdPattern, { message: '知识库不正确' })
  datasetId!: string;

  @IsOptional()
  @IsString({ message: '标题不正确' })
  @IsNotEmpty({ message: '标题不正确' })
  @MaxLength(80, { message: '标题过长' })
  title?: string;
}
