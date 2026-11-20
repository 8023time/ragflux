/**
 * 业务编号。用户、知识库、会话、文档、模型和消息在写入时调用 createId，
 * 不使用数据库自增。路径参数用 ParseIdPipe 校验格式。
 */
import { BadRequestException, Injectable, PipeTransform } from '@nestjs/common';
import { v7 } from 'uuid';

/** UUID v7 去掉连字符后的 32 位小写十六进制。 */
export const businessIdPattern = /^[0-9a-f]{32}$/;

/** 用 uuid 的 v7 生成编号，去掉连字符后固定 32 位。 */
export function createId(): string {
  return v7().replaceAll('-', '');
}

/** 判断值是否为 createId 生成的业务编号。 */
export function isBusinessId(value: unknown): value is string {
  return typeof value === 'string' && businessIdPattern.test(value);
}

/** 校验路径里的业务编号，格式不对时返回 400。 */
@Injectable()
export class ParseIdPipe implements PipeTransform<string, string> {
  transform(value: string): string {
    if (!isBusinessId(value)) {
      throw new BadRequestException('编号不正确');
    }
    return value;
  }
}
