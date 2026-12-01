import { ArrayMaxSize, ArrayMinSize, IsArray, IsBoolean, Matches } from 'class-validator';
import { businessIdPattern } from '@libs/shared/common';
import type { BatchUpdateChunkRequest } from '@ragflux/shared/chunk';

export class BatchUpdateChunkDto implements BatchUpdateChunkRequest {
  @IsArray({ message: '请选择分块' })
  @ArrayMinSize(1, { message: '请选择分块' })
  @ArrayMaxSize(100, { message: '一次最多操作 100 个分块' })
  @Matches(businessIdPattern, { each: true, message: '分块编号不正确' })
  chunkIds!: string[];

  @IsBoolean({ message: '请指定是否启用' })
  enabled!: boolean;
}
