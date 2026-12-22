import { IsInt, IsNotEmpty, IsString, Matches, Max, MaxLength, Min } from 'class-validator';
import { businessIdPattern } from '@libs/shared/common';
import type { InitMultipartRequest } from '@ragflux/shared/document';
import { FILE_HASH_PATTERN, MAX_UPLOAD_BYTES } from '../helper/constants.js';

export class InitMultipartDto implements InitMultipartRequest {
  @Matches(businessIdPattern, { message: '知识库编号不正确' })
  datasetId!: string;

  @IsString({ message: '请输入文件名' })
  @IsNotEmpty({ message: '请输入文件名' })
  @MaxLength(200, { message: '文件名过长' })
  fileName!: string;

  @IsInt({ message: '文件大小不正确' })
  @Min(1, { message: '文件大小不正确' })
  @Max(MAX_UPLOAD_BYTES, { message: '文件超过 5GB' })
  sizeBytes!: number;

  @IsString({ message: '请输入文件哈希' })
  @Matches(FILE_HASH_PATTERN, { message: '文件哈希不正确' })
  fileHash!: string;
}
