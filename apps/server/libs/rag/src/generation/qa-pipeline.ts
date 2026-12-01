/**
 * 问答流水线由 API 调用。检索问题由会话记忆规划，这里负责混合召回、重排和基于分块的生成。
 * 引用编号 [n] 对应当次重排后的名次。消息落库由 API 完成。
 */
import type { RetrievalHit } from '@ragflux/shared/retrieval';
import {
  planQueries,
  streamReply,
  type ChatService,
  type ChatTurn,
  type EmbeddingService,
  type ModelEndpoint,
} from '@libs/ai';
import type { VectorStoreService } from '@libs/shared/database';
import { retrieveHybrid } from '../retrieval/retrieve.js';
import { rerankHits } from '../retrieval/rerank.js';

type QaDeps = {
  vectorStore: VectorStoreService;
  embedding: EmbeddingService;
  chat: ChatService;
};

/** 问答流水线的输入。消息落库由 API 完成。 */
export type QaInput = {
  datasetId: string;
  endpoint: ModelEndpoint;
  chatEndpoint: ModelEndpoint;
  question: string;
  history: ChatTurn[];
  topK: number;
  onDelta: (text: string) => void;
};

/** 混合召回后送入重排的候选条数。 */
const RECALL_K = 20;

/** 先按会话记忆规划检索问题，再混合召回、重排，最后基于分块流式生成。引用编号 [n] 对应当次重排后的名次。
 * @param deps 向量库、嵌入和对话
 * @param input 问答输入
 * @returns 完整回答和重排后的命中
 */
export async function runQaPipeline(deps: QaDeps, input: QaInput): Promise<{ answer: string; hits: RetrievalHit[] }> {
  const plan = await planQueries(deps.chat, input.chatEndpoint, input.question, input.history);
  if (plan.kind === 'clarify') {
    const answer = plan.question;
    input.onDelta(answer);
    return { answer, hits: [] };
  }
  const queries = plan.queries.length > 0 ? plan.queries : [input.question];
  const candidates = await mergeHits(deps, input, queries);
  const hits = await rerankHits(deps.chat, input.chatEndpoint, input.question, candidates, input.topK);
  const answer = await generate(deps, input, hits);
  return { answer, hits };
}

/** 按多个问题分别混合召回，同一分块保留更高分，再按分数截断到候选上限。
 * @param deps 向量库、嵌入和对话
 * @param input 问答输入
 * @param queries 检索问题
 * @returns 待重排的候选命中
 */
async function mergeHits(deps: QaDeps, input: QaInput, queries: string[]): Promise<RetrievalHit[]> {
  const merged = new Map<string, RetrievalHit>();
  for (const query of queries) {
    const hits = await retrieveHybrid(
      deps.vectorStore,
      deps.embedding,
      input.datasetId,
      input.endpoint,
      query,
      RECALL_K,
    );
    for (const hit of hits) {
      const existing = merged.get(hit.chunkId);
      if (!existing || hit.score > existing.score) {
        merged.set(hit.chunkId, hit);
      }
    }
  }
  return [...merged.values()].sort((left, right) => right.score - left.score).slice(0, RECALL_K);
}

/** 根据分块流式生成回答。没有命中时说明没找到并追问一句。记忆和对话模型调用在 ai。
 * @param deps 向量库、嵌入和对话
 * @param input 问答输入
 * @param hits 重排后的分块
 * @returns 完整回答
 */
async function generate(deps: QaDeps, input: QaInput, hits: RetrievalHit[]): Promise<string> {
  if (hits.length === 0) {
    return clarifyEmpty(deps, input);
  }
  const evidence = hits
    .map((hit, index) => `[${index + 1}] ${hit.documentName}\n${hit.content.slice(0, 1500)}`)
    .join('\n\n');
  return streamReply(deps.chat, {
    endpoint: input.chatEndpoint,
    system: '你是知识库问答助手。只根据给定分块回答，用 [n] 标注依据，n 是分块序号。资料不足就说明，不要编造。',
    history: input.history,
    user: `问题：${input.question}\n\n分块：\n${evidence}`,
    onDelta: input.onDelta,
  });
}

/** 没有命中时说明没找到并追问一句。澄清调用失败时回退固定文案。
 * @param deps 向量库、嵌入和对话
 * @param input 问答输入
 * @returns 完整回答
 */
async function clarifyEmpty(deps: QaDeps, input: QaInput): Promise<string> {
  try {
    return await streamReply(deps.chat, {
      endpoint: input.chatEndpoint,
      system: '你是知识库问答助手。知识库里没有检索到相关内容时，说明情况，并追问用户补充信息。',
      history: input.history,
      user: `问题：${input.question}\n\n知识库里没有找到相关内容。`,
      onDelta: input.onDelta,
    });
  } catch {
    const answer = '知识库里没有找到相关内容。';
    input.onDelta(answer);
    return answer;
  }
}
