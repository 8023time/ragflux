/**
 * 用短期记忆规划检索问题。只调用对话模型，不访问知识库。
 * 没有历史时直接用当前问题，避免无意义的路由请求。
 */
import { HumanMessage, SystemMessage } from '@langchain/core/messages';
import type { ChatService } from './chat.service.js';
import { formatMemory, type ChatTurn } from '../memory/memory.js';

type QueryRoute = 'direct' | 'rewrite' | 'decompose';

/** 没有历史时直接检索。有历史时让模型选择直接检索、改写或拆成子问题。
 * @param chat 对话模型
 * @param question 当前问题
 * @param history 已读出的历史消息
 * @returns 用于召回的问题
 */
export async function planQueries(chat: ChatService, question: string, history: ChatTurn[]): Promise<string[]> {
  if (history.length === 0) {
    return [question];
  }
  const raw = await chat.complete(chat.chatEndpoint(), [
    new SystemMessage(
      '你是检索路由器。只输出 JSON：{"route":"direct"|"rewrite"|"decompose","queries":["..."]}。direct 表示当前问题可以独立检索；rewrite 表示要结合历史改写成一个问题；decompose 表示拆成最多 4 个子问题。',
    ),
    new HumanMessage(`历史：\n${formatMemory(history)}\n\n当前问题：${question}`),
  ]);
  const planned = readRoute(raw);
  if (planned.route === 'direct') {
    return [question];
  }
  if (planned.route === 'rewrite') {
    return [await rewriteQuery(chat, question, history, planned.queries)];
  }
  return decomposeQuery(chat, question, planned.queries);
}

/** 把当前问题改写成一句可以独立检索的话。路由已经给出改写结果时直接使用。
 * @param chat 对话模型
 * @param question 当前问题
 * @param history 已读出的历史消息
 * @param queries 路由返回的候选问题
 * @returns 改写后的问题
 */
async function rewriteQuery(
  chat: ChatService,
  question: string,
  history: ChatTurn[],
  queries: string[],
): Promise<string> {
  const ready = queries.find((query) => query.trim());
  if (ready) {
    return ready.trim();
  }
  const text = await chat.complete(chat.chatEndpoint(), [
    new SystemMessage('结合历史把当前问题改写成一句可以独立检索的话。只输出这句问题。'),
    new HumanMessage(`历史：\n${formatMemory(history)}\n\n当前问题：${question}`),
  ]);
  return text.trim() || question;
}

/** 把问题拆成最多 4 个可以分别检索的子问题。路由已经给出子问题时直接使用。
 * @param chat 对话模型
 * @param question 当前问题
 * @param queries 路由返回的候选子问题
 * @returns 子问题列表
 */
async function decomposeQuery(chat: ChatService, question: string, queries: string[]): Promise<string[]> {
  const ready = queries
    .map((query) => query.trim())
    .filter(Boolean)
    .slice(0, 4);
  if (ready.length > 0) {
    return ready;
  }
  const text = await chat.complete(chat.chatEndpoint(), [
    new SystemMessage('把问题拆成最多 4 个可以分别检索的子问题。每行一个，不要编号。'),
    new HumanMessage(question),
  ]);
  const lines = text
    .split('\n')
    .map((line) => line.replace(/^\d+[.、]\s*/, '').trim())
    .filter(Boolean)
    .slice(0, 4);
  return lines.length > 0 ? lines : [question];
}

/** 解析路由模型返回的 JSON。解析失败时按改写处理。
 * @param text 模型原文
 * @returns 路由和候选问题
 */
function readRoute(text: string): { route: QueryRoute; queries: string[] } {
  const match = text.match(/\{[\s\S]*\}/);
  if (!match) {
    return { route: 'rewrite', queries: [] };
  }
  try {
    const parsed = JSON.parse(match[0]) as { route?: string; queries?: unknown };
    const queries = Array.isArray(parsed.queries)
      ? parsed.queries.filter((item): item is string => typeof item === 'string' && item.trim().length > 0).slice(0, 4)
      : [];
    if (parsed.route === 'direct' || parsed.route === 'rewrite' || parsed.route === 'decompose') {
      return { route: parsed.route, queries };
    }
  } catch {
    return { route: 'rewrite', queries: [] };
  }
  return { route: 'rewrite', queries: [] };
}
