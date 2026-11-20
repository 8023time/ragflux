import { IsNotEmpty, IsString, Matches, MaxLength } from 'class-validator';
import { businessIdPattern } from '@libs/shared/common';
import type { ChatCompletionRequest } from '@ragflux/shared/session';

export class ChatCompletionDto implements ChatCompletionRequest {
  @Matches(businessIdPattern, { message: '会话不正确' })
  sessionId!: string;

  @IsString({ message: '请输入问题' })
  @IsNotEmpty({ message: '请输入问题' })
  @MaxLength(4000, { message: '问题过长' })
  content!: string;
}
