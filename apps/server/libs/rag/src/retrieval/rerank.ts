/**
 * 召回后的 LLM 精排。让对话模型按相关度重排候选，解析失败时回退原顺序，绝不阻断生成。
 */
import { HumanMessage, SystemMessage } from '@langchain/core/messages';
import type { RetrievalHit } from '@ragflux/shared/retrieval';
import type { ChatService, ModelEndpoint } from '@libs/ai';

const RERANK_SNIPPET_CHARS = 500;

/** 用对话模型按相关度重排候选，返回 topK 条。候选不超过 topK 或调用失败时直接截断原顺序。
 * @param chat 对话服务
 * @param endpoint 用户登记的外部对话模型
 * @param question 当前问题
 * @param hits 待重排的候选
 * @param topK 返回条数
 * @returns 重排后的命中
 */
export async function rerankHits(
  chat: ChatService,
  endpoint: ModelEndpoint,
  question: string,
  hits: RetrievalHit[],
  topK: number,
): Promise<RetrievalHit[]> {
  if (hits.length <= topK) {
    return hits;
  }
  const listing = hits.map((hit, index) => `[${index + 1}] ${hit.content.slice(0, RERANK_SNIPPET_CHARS)}`).join('\n');
  try {
    const raw = await chat.complete(endpoint, [
      new SystemMessage('你是重排器。只输出 JSON 数组，按与问题的相关度从高到低排列候选编号，例如 [3,1,2]。'),
      new HumanMessage(`问题：${question}\n\n候选：\n${listing}`),
    ]);
    return readRank(raw, hits, topK);
  } catch {
    return hits.slice(0, topK);
  }
}

/** 解析重排模型返回的编号数组，映射回命中；缺失的按原顺序补在末尾。解析失败时保留原顺序。
 * @param text 模型原文
 * @param hits 候选命中
 * @param topK 返回条数
 * @returns 重排后的命中
 */
function readRank(text: string, hits: RetrievalHit[], topK: number): RetrievalHit[] {
  const match = text.match(/\s*\[[\s\S]*\]/);
  if (!match) {
    return hits.slice(0, topK);
  }
  try {
    const parsed = JSON.parse(match[0]) as unknown;
    if (!Array.isArray(parsed)) {
      return hits.slice(0, topK);
    }
    const seen = new Set<number>();
    const ordered: RetrievalHit[] = [];
    for (const value of parsed) {
      const index = typeof value === 'number' ? value : NaN;
      if (!Number.isInteger(index) || index < 1 || index > hits.length || seen.has(index)) {
        continue;
      }
      seen.add(index);
      ordered.push(hits[index - 1]);
    }
    if (ordered.length === 0) {
      return hits.slice(0, topK);
    }
    for (const [index, hit] of hits.entries()) {
      if (!seen.has(index + 1)) {
        ordered.push(hit);
      }
    }
    return ordered.slice(0, topK);
  } catch {
    return hits.slice(0, topK);
  }
}
