import { Type } from 'class-transformer';
import { IsInt, IsOptional, Max, Min } from 'class-validator';
import type { ListModelRequest } from '@ragflux/shared/model';

export class ListVisionModelDto implements ListModelRequest {
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: '页码不正确' })
  @Min(1, { message: '页码不正确' })
  page?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: '每页数量不正确' })
  @Min(1, { message: '每页数量不正确' })
  @Max(100, { message: '每页数量不能超过 100' })
  pageSize?: number;
}
