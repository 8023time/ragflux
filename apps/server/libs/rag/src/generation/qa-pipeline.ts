/**
 * 问答流水线由 API 调用。检索问题由会话记忆规划，这里只负责召回、重排和基于分块的生成。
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
import { retrieveChunks } from '../retrieval/retrieve.js';

type QaDeps = {
  vectorStore: VectorStoreService;
  embedding: EmbeddingService;
  chat: ChatService;
};

/** 问答流水线的输入。消息落库由 API 完成。 */
export type QaInput = {
  datasetId: string;
  endpoint: ModelEndpoint;
  question: string;
  history: ChatTurn[];
  topK: number;
  onDelta: (text: string) => void;
};

/** 先按会话记忆规划检索问题，再召回重排，最后基于分块流式生成。引用编号 [n] 对应当次重排后的名次。
 * @param deps 向量库、嵌入和对话
 * @param input 问答输入
 * @returns 完整回答和重排后的命中
 */
export async function runQaPipeline(deps: QaDeps, input: QaInput): Promise<{ answer: string; hits: RetrievalHit[] }> {
  const queries = await planQueries(deps.chat, input.question, input.history);
  const hits = await mergeHits(deps, input, queries.length > 0 ? queries : [input.question]);
  const answer = await generate(deps, input, hits);
  return { answer, hits };
}

/** 按多个问题分别召回，同一分块保留更高分，再按分数截断。
 * @param deps 向量库、嵌入和对话
 * @param input 问答输入
 * @param queries 检索问题
 * @returns 重排后的命中
 */
async function mergeHits(deps: QaDeps, input: QaInput, queries: string[]): Promise<RetrievalHit[]> {
  const merged = new Map<string, RetrievalHit>();
  for (const query of queries) {
    const hits = await retrieveChunks(
      deps.vectorStore,
      deps.embedding,
      input.datasetId,
      input.endpoint,
      query,
      input.topK,
    );
    for (const hit of hits) {
      const existing = merged.get(hit.chunkId);
      if (!existing || hit.score > existing.score) {
        merged.set(hit.chunkId, hit);
      }
    }
  }
  return [...merged.values()].sort((left, right) => right.score - left.score).slice(0, input.topK);
}

/** 根据分块流式生成回答。没有命中时返回固定说明。记忆和对话模型调用在 ai。
 * @param deps 向量库、嵌入和对话
 * @param input 问答输入
 * @param hits 重排后的分块
 * @returns 完整回答
 */
async function generate(deps: QaDeps, input: QaInput, hits: RetrievalHit[]): Promise<string> {
  if (hits.length === 0) {
    const answer = '知识库里没有找到相关内容。';
    input.onDelta(answer);
    return answer;
  }
  const evidence = hits
    .map((hit, index) => `[${index + 1}] ${hit.documentName}\n${hit.content.slice(0, 1500)}`)
    .join('\n\n');
  return streamReply(deps.chat, {
    system: '你是知识库问答助手。只根据给定分块回答，用 [n] 标注依据，n 是分块序号。资料不足就说明，不要编造。',
    history: input.history,
    user: `问题：${input.question}\n\n分块：\n${evidence}`,
    onDelta: input.onDelta,
  });
}
