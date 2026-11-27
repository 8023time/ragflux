import { IsNotEmpty, IsString, MaxLength } from 'class-validator';
import type { UpdateSessionRequest } from '@ragflux/shared/session';

export class UpdateSessionDto implements UpdateSessionRequest {
  @IsString({ message: '标题不正确' })
  @IsNotEmpty({ message: '请输入会话名称' })
  @MaxLength(80, { message: '标题过长' })
  title!: string;
}
