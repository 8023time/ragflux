import { IsNotEmpty, IsOptional, IsString, Matches, ValidateIf } from 'class-validator';
import { businessIdPattern } from '@libs/shared/common';
import type { UpdateDatasetRequest } from '@ragflux/shared/dataset';

export class UpdateDatasetDto implements UpdateDatasetRequest {
  @IsOptional()
  @IsString({ message: '请输入知识库名称' })
  @IsNotEmpty({ message: '请输入知识库名称' })
  name?: string;

  @IsOptional()
  @IsString({ message: '描述格式不正确' })
  description?: string;

  @IsOptional()
  @IsString({ message: '请输入解析模板' })
  @IsNotEmpty({ message: '请输入解析模板' })
  chunkStrategy?: string;

  @IsOptional()
  @ValidateIf((_, value) => value !== null)
  @IsString({ message: '嵌入模型不正确' })
  @Matches(businessIdPattern, { message: '嵌入模型不正确' })
  embedModelId?: string | null;

  @IsOptional()
  @IsString({ message: '嵌入模型标识不正确' })
  embedModel?: string;

  @IsOptional()
  @IsString({ message: '视觉模型不正确' })
  @ValidateIf((_, value) => value !== '')
  @Matches(businessIdPattern, { message: '视觉模型不正确' })
  visionModelId?: string;

  @IsOptional()
  @IsString({ message: '视觉模型标识不正确' })
  visionModel?: string;
}
