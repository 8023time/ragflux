import { IsNotEmpty, IsString } from 'class-validator';
import type { ListMultipartPartsRequest } from '@ragflux/shared/document';

export class ListMultipartPartsDto implements ListMultipartPartsRequest {
  @IsString({ message: '请输入分片任务编号' })
  @IsNotEmpty({ message: '请输入分片任务编号' })
  uploadId!: string;
}
