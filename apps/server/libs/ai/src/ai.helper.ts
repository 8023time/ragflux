/**
 * 对话、嵌入和视觉共用的客户端与错误处理。
 * 失败时只向调用方抛出简短中文错误，密钥和第三方原文留在日志里并会打码。
 */
import { ChatOpenAI } from '@langchain/openai';
import { Logger } from '@nestjs/common';
import type { ModelEndpoint } from './ai.type.js';

const logger = new Logger('Ai');

/** 创建对话或视觉用的 OpenAI 兼容客户端。
 * 千问默认先把草稿写进 reasoning_content，content 保持空字符串。问答只读 content，不关掉思考时页面会一直空白。
 * @param endpoint 模型地址
 * @param temperature 采样温度
 * @param thinking 是否开启思考。问答传 false
 * @returns 对话客户端
 */
export function chatModel(endpoint: ModelEndpoint, temperature: number, thinking = true) {
  return new ChatOpenAI({
    model: endpoint.model,
    apiKey: endpoint.apiKey,
    temperature,
    timeout: 60_000,
    streamUsage: false,
    ...(thinking ? {} : { modelKwargs: { enable_thinking: false } }),
    configuration: { baseURL: endpoint.baseUrl.replace(/\/+$/, '') },
  });
}

/** 执行模型调用。失败时记录打码后的原因，并向调用方抛出指定的中文错误。
 * @param endpoint 模型地址，仅用于日志
 * @param message 返回给调用方的错误文案
 * @param run 实际的模型调用
 * @returns 调用结果
 */
export async function guard<T>(endpoint: ModelEndpoint, message: string, run: () => Promise<T>): Promise<T> {
  try {
    return await run();
  } catch (error) {
    if (error instanceof Error && error.message === message) {
      throw error;
    }
    logFailure(endpoint, error);
    throw new Error(message);
  }
}

/** 记录模型调用失败。日志中的密钥会替换成 ***。
 * @param endpoint 模型地址
 * @param error 原始错误
 */
export function logFailure(endpoint: ModelEndpoint, error: unknown) {
  const raw = error instanceof Error ? error.message : String(error);
  const safe = endpoint.apiKey ? raw.replaceAll(endpoint.apiKey, '***') : raw;
  logger.error(`模型调用失败 model=${endpoint.model}: ${safe}`);
}

/** 从模型响应里取出文本。
 * @param content 字符串或内容片段数组
 * @returns 拼接后的文本。无法识别时为空字符串
 */
export function messageText(content: unknown): string {
  if (typeof content === 'string') {
    return content;
  }
  if (!Array.isArray(content)) {
    return '';
  }
  return content
    .map((part) => {
      if (typeof part === 'string') {
        return part;
      }
      if (part && typeof part === 'object' && 'text' in part && typeof part.text === 'string') {
        return part.text;
      }
      return '';
    })
    .join('');
}
