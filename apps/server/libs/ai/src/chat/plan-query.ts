/**
 * 用短期记忆规划检索问题。只调用对话模型，不访问知识库。
 * 没有历史时，打招呼直接回复；其余问题用原文检索，避免无意义的路由请求。
 */
import { HumanMessage, SystemMessage } from '@langchain/core/messages';
import type { ModelEndpoint } from '../ai.type.js';
import type { ChatService } from './chat.service.js';
import { formatMemory, type ChatTurn } from '../memory/memory.js';

type QueryRoute = 'direct' | 'rewrite' | 'decompose' | 'clarify';

/** 查询规划结果：要么给出一组检索问题，要么需要反问用户澄清。 */
export type QueryPlan = { kind: 'queries'; queries: string[] } | { kind: 'clarify'; question: string };

/** 整句都是寒暄时不检索。后面跟着具体问题时仍要检索。 */
const SMALL_TALK =
  /^(?:(?:你好|您好)[呀啊哦]?|嗨|哈喽|hi|hello|hey|在吗|在不在|早上好|中午好|下午好|晚上好|谢谢|谢谢你|多谢)[!！。.~～?？\s]*$/i;

/** 没有历史时，寒暄直接回复，其余问题直接检索。有历史时让模型选择直接检索、改写、拆成子问题，或反问澄清。
 * @param chat 对话服务
 * @param endpoint 用户登记的外部对话模型
 * @param question 当前问题
 * @param history 已读出的历史消息
 * @returns 查询规划
 */
export async function planQueries(
  chat: ChatService,
  endpoint: ModelEndpoint,
  question: string,
  history: ChatTurn[],
): Promise<QueryPlan> {
  if (history.length === 0) {
    if (SMALL_TALK.test(question.trim())) {
      const reply = await chat.complete(endpoint, [
        new SystemMessage(
          '你是知识库问答助手。用户只是在打招呼，不需要检索知识库。用一两句中文回应，并请对方提出具体问题。',
        ),
        new HumanMessage(question.trim()),
      ]);
      return { kind: 'clarify', question: reply.trim() || '你好，想问知识库里的什么？' };
    }
    return { kind: 'queries', queries: [question] };
  }
  const raw = await chat.complete(endpoint, [
    new SystemMessage(
      '你是检索路由器。只输出 JSON：{"route":"direct"|"rewrite"|"decompose"|"clarify","queries":["..."],"question":"..."}。direct 表示当前问题可以独立检索；rewrite 表示要结合历史改写成一个问题；decompose 表示拆成最多 4 个子问题；clarify 表示追问信息不足，需要反问用户澄清。',
    ),
    new HumanMessage(`历史：\n${formatMemory(history)}\n\n当前问题：${question}`),
  ]);
  const planned = readRoute(raw);
  if (planned.route === 'direct') {
    return { kind: 'queries', queries: [question] };
  }
  if (planned.route === 'rewrite') {
    return { kind: 'queries', queries: [await rewriteQuery(chat, endpoint, question, history, planned.queries)] };
  }
  if (planned.route === 'decompose') {
    return { kind: 'queries', queries: await decomposeQuery(chat, endpoint, question, planned.queries) };
  }
  return { kind: 'clarify', question: planned.question.trim() || '你能再具体一点吗？' };
}

/** 把当前问题改写成一句可以独立检索的话。路由已经给出改写结果时直接使用。
 * @param chat 对话服务
 * @param endpoint 用户登记的外部对话模型
 * @param question 当前问题
 * @param history 已读出的历史消息
 * @param queries 路由返回的候选问题
 * @returns 改写后的问题
 */
async function rewriteQuery(
  chat: ChatService,
  endpoint: ModelEndpoint,
  question: string,
  history: ChatTurn[],
  queries: string[],
): Promise<string> {
  const ready = queries.find((query) => query.trim());
  if (ready) {
    return ready.trim();
  }
  const text = await chat.complete(endpoint, [
    new SystemMessage('结合历史把当前问题改写成一句可以独立检索的话。只输出这句问题。'),
    new HumanMessage(`历史：\n${formatMemory(history)}\n\n当前问题：${question}`),
  ]);
  return text.trim() || question;
}

/** 把问题拆成最多 4 个可以分别检索的子问题。路由已经给出子问题时直接使用。
 * @param chat 对话服务
 * @param endpoint 用户登记的外部对话模型
 * @param question 当前问题
 * @param queries 路由返回的候选子问题
 * @returns 子问题列表
 */
async function decomposeQuery(
  chat: ChatService,
  endpoint: ModelEndpoint,
  question: string,
  queries: string[],
): Promise<string[]> {
  const ready = queries
    .map((query) => query.trim())
    .filter(Boolean)
    .slice(0, 4);
  if (ready.length > 0) {
    return ready;
  }
  const text = await chat.complete(endpoint, [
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
 * @returns 路由、候选问题和澄清问题
 */
function readRoute(text: string): { route: QueryRoute; queries: string[]; question: string } {
  const match = text.match(/\{[\s\S]*\}/);
  if (!match) {
    return { route: 'rewrite', queries: [], question: '' };
  }
  try {
    const parsed = JSON.parse(match[0]) as { route?: string; queries?: unknown; question?: unknown };
    const queries = Array.isArray(parsed.queries)
      ? parsed.queries.filter((item): item is string => typeof item === 'string' && item.trim().length > 0).slice(0, 4)
      : [];
    const question = typeof parsed.question === 'string' ? parsed.question.trim() : '';
    if (
      parsed.route === 'direct' ||
      parsed.route === 'rewrite' ||
      parsed.route === 'decompose' ||
      parsed.route === 'clarify'
    ) {
      return { route: parsed.route, queries, question };
    }
  } catch {
    return { route: 'rewrite', queries: [], question: '' };
  }
  return { route: 'rewrite', queries: [], question: '' };
}
