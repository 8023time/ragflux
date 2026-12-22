import { IsInt, IsNotEmpty, IsString, Max, MaxLength, Min } from 'class-validator';
import type { CreateUploadUrlRequest } from '@ragflux/shared/document';
import { MAX_PUT_BYTES } from '../helper/constants.js';

export class CreateUploadUrlDto implements CreateUploadUrlRequest {
  @IsString({ message: '请输入文件名' })
  @IsNotEmpty({ message: '请输入文件名' })
  @MaxLength(200, { message: '文件名过长' })
  fileName!: string;

  @IsInt({ message: '文件大小不正确' })
  @Min(1, { message: '文件大小不正确' })
  @Max(MAX_PUT_BYTES, { message: '文件超过整包直传上限，请使用分片上传' })
  sizeBytes!: number;
}
