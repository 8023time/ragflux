/**
 * 短期会话记忆。只处理调用方已经读出的最近几轮，不访问数据库，也不调用模型。
 * 路由和生成对单条内容的截断长度不同，避免提示过长。
 */
import { AIMessage, HumanMessage, type BaseMessage } from '@langchain/core/messages';

/** 一轮已经落库的对话。角色沿用会话消息里的 user / assistant。 */
export type ChatTurn = {
  role: string;
  content: string;
};

const MEMORY_TURNS = 8;
const MESSAGE_CHARS = 1000;
const ROUTE_CHARS = 500;

/** 取最近几轮，供路由和生成共用。
 * @param history 历史消息，按时间从旧到新
 * @returns 截断后的记忆
 */
export function recentMemory(history: ChatTurn[]): ChatTurn[] {
  return history.slice(-MEMORY_TURNS);
}

/** 把最近对话整理成发给路由模型的文本。
 * @param history 历史消息
 * @returns 带角色前缀的历史文本
 */
export function formatMemory(history: ChatTurn[]): string {
  return recentMemory(history)
    .map((item) => `${item.role === 'assistant' ? '助手' : '用户'}：${item.content.slice(0, ROUTE_CHARS)}`)
    .join('\n');
}

/** 把最近对话转成模型消息。助手轮用 AIMessage，其余视为用户。
 * @param history 历史消息
 * @returns 可直接放进对话请求的消息
 */
export function memoryMessages(history: ChatTurn[]): BaseMessage[] {
  return recentMemory(history).map((item) =>
    item.role === 'assistant'
      ? new AIMessage(item.content.slice(0, MESSAGE_CHARS))
      : new HumanMessage(item.content.slice(0, MESSAGE_CHARS)),
  );
}
