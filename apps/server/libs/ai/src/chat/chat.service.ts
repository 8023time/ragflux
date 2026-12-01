import { HumanMessage, type BaseMessage } from '@langchain/core/messages';
import { Injectable } from '@nestjs/common';
import { chatModel, guard, logFailure, messageText } from '../ai.helper.js';
import type { ModelEndpoint } from '../ai.type.js';

/**
 * 对话模型调用。地址由调用方传入，来自用户登记的外部模型。
 * 检索问题规划和带记忆的回答在同目录的函数里，它们通过这里访问模型。
 * 失败时只抛出简短中文错误，密钥和第三方原文留在日志里并会打码。
 */
@Injectable()
export class ChatService {
  /** 完成一次短对话，用于检索路由和查询改写。
   * @param endpoint 模型地址
   * @param messages 发给模型的消息
   * @returns 模型返回的文本
   */
  async complete(endpoint: ModelEndpoint, messages: BaseMessage[]): Promise<string> {
    return guard(endpoint, '对话模型调用失败', async () => {
      const response = await chatModel(endpoint, 0, false).invoke(messages);
      return messageText(response.content);
    });
  }

  /** 流式生成问答正文。调用方负责把增量写进 SSE。
   * @param endpoint 模型地址
   * @param messages 发给模型的消息
   * @returns 按增量产出的文本
   */
  async *stream(endpoint: ModelEndpoint, messages: BaseMessage[]): AsyncGenerator<string> {
    const model = chatModel(endpoint, 0.2, false);
    let stream: AsyncIterable<{ content: unknown }>;
    try {
      stream = await model.stream(messages);
    } catch (error) {
      logFailure(endpoint, error);
      throw new Error('对话模型调用失败');
    }

    try {
      for await (const chunk of stream) {
        const text = messageText(chunk.content);
        if (text) {
          yield text;
        }
      }
    } catch (error) {
      logFailure(endpoint, error);
      throw new Error('对话模型调用失败');
    }
  }

  /** 测试对话模型。能返回文本即可，不落库。
   * @param endpoint 对话模型地址
   */
  async testChat(endpoint: ModelEndpoint): Promise<void> {
    const text = await this.complete(endpoint, [new HumanMessage('回复一个字：好')]);
    if (!text.trim()) {
      throw new Error('对话模型没有返回内容');
    }
  }
}
