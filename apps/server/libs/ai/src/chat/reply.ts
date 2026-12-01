/**
 * 带短期记忆的流式回答。系统提示和用户内容由调用方决定，这里只拼记忆并调用对话模型。
 * 不写会话消息。
 */
import { HumanMessage, SystemMessage } from '@langchain/core/messages';
import type { ModelEndpoint } from '../ai.type.js';
import type { ChatService } from './chat.service.js';
import { memoryMessages, type ChatTurn } from '../memory/memory.js';

/** 带短期记忆的一次流式回答。系统提示和用户内容由调用方决定。 */
export type StreamReplyInput = {
  endpoint: ModelEndpoint;
  system: string;
  history: ChatTurn[];
  user: string;
  onDelta: (text: string) => void;
};

/** 把系统提示、短期记忆和用户内容发给对话模型，并逐段回调增量。
 * @param chat 对话服务
 * @param input 外部对话模型、系统提示、记忆、用户内容和增量回调
 * @returns 完整回答
 */
export async function streamReply(chat: ChatService, input: StreamReplyInput): Promise<string> {
  const messages = [new SystemMessage(input.system), ...memoryMessages(input.history), new HumanMessage(input.user)];
  let answer = '';
  for await (const delta of chat.stream(input.endpoint, messages)) {
    answer += delta;
    input.onDelta(delta);
  }
  return answer;
}
