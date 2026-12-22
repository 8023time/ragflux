import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsInt,
  IsNotEmpty,
  IsString,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import type { CompleteMultipartRequest } from '@ragflux/shared/document';
import { MAX_PART_COUNT } from '../helper/constants.js';

class CompleteMultipartPartDto {
  @IsInt({ message: '分片序号不正确' })
  @Min(1, { message: '分片序号不正确' })
  @Max(MAX_PART_COUNT, { message: '分片序号不正确' })
  partNumber!: number;

  @IsString({ message: '请输入分片 etag' })
  @IsNotEmpty({ message: '请输入分片 etag' })
  @MaxLength(200, { message: '分片 etag 过长' })
  etag!: string;
}

export class CompleteMultipartDto implements CompleteMultipartRequest {
  @IsString({ message: '请输入分片任务编号' })
  @IsNotEmpty({ message: '请输入分片任务编号' })
  uploadId!: string;

  @IsArray({ message: '请提供分片列表' })
  @ArrayMinSize(1, { message: '请提供分片列表' })
  @ArrayMaxSize(MAX_PART_COUNT, { message: '分片数量过多' })
  @ValidateNested({ each: true })
  @Type(() => CompleteMultipartPartDto)
  parts!: CompleteMultipartPartDto[];
}
