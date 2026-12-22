import { IsNotEmpty, IsString } from 'class-validator';
import type { AbortMultipartRequest } from '@ragflux/shared/document';

export class AbortMultipartDto implements AbortMultipartRequest {
  @IsString({ message: '请输入分片任务编号' })
  @IsNotEmpty({ message: '请输入分片任务编号' })
  uploadId!: string;
}
