import { ArrayMaxSize, ArrayMinSize, IsArray, IsInt, IsNotEmpty, IsString, Max, Min } from 'class-validator';
import type { SignMultipartPartsRequest } from '@ragflux/shared/document';
import { MAX_PART_COUNT, MAX_SIGN_PARTS } from '../helper/constants.js';

export class SignMultipartPartsDto implements SignMultipartPartsRequest {
  @IsString({ message: '请输入分片任务编号' })
  @IsNotEmpty({ message: '请输入分片任务编号' })
  uploadId!: string;

  @IsArray({ message: '请提供分片序号' })
  @ArrayMinSize(1, { message: '请提供分片序号' })
  @ArrayMaxSize(MAX_SIGN_PARTS, { message: '一次最多签发 100 个分片地址' })
  @IsInt({ each: true, message: '分片序号不正确' })
  @Min(1, { each: true, message: '分片序号不正确' })
  @Max(MAX_PART_COUNT, { each: true, message: '分片序号不正确' })
  partNumbers!: number[];
}
