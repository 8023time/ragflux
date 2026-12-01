/**
 * 混合召回融合。稠密向量与关键词召回的分数量纲不同，用 RRF 按排名合并，避免直接比较原始分数。
 * 返回结果按 RRF 分数排序，但保留每个命中自身的 score（余弦或三元组相似度）供引用展示。
 */
const RRF_K = 60;

/** 把稠密和稀疏两路召回按 chunkId 用 RRF 合并，降序截断到 topK。
 * @param dense 稠密向量召回
 * @param sparse 关键词召回
 * @param topK 返回条数
 * @returns 按 RRF 相关度排序的命中
 */
export function fuseRrf<T extends { chunkId: string }>(dense: T[], sparse: T[], topK: number): T[] {
  const rrf = new Map<string, number>();
  const items = new Map<string, T>();
  const add = (list: T[]) => {
    list.forEach((item, rank) => {
      rrf.set(item.chunkId, (rrf.get(item.chunkId) ?? 0) + 1 / (RRF_K + rank + 1));
      if (!items.has(item.chunkId)) {
        items.set(item.chunkId, item);
      }
    });
  };
  add(dense);
  add(sparse);
  return [...rrf.entries()]
    .sort((left, right) => right[1] - left[1])
    .slice(0, topK)
    .map(([chunkId]) => items.get(chunkId))
    .filter((item): item is T => item !== undefined);
}

/** 按向量权重混合两路分数。关键词权重是 1 减向量权重。
 * @param dense 稠密向量召回
 * @param sparse 关键词召回
 * @param vectorWeight 向量分数权重，范围 0 到 1
 * @param topK 返回条数
 * @returns 按混合分数排序的命中
 */
export function fuseWeighted<T extends { chunkId: string; score: number }>(
  dense: T[],
  sparse: T[],
  vectorWeight: number,
  topK: number,
): T[] {
  const weight = Math.min(1, Math.max(0, vectorWeight));
  const merged = new Map<string, T>();
  const add = (list: T[], factor: number) => {
    for (const item of list) {
      const score = Math.round(item.score * factor * 10_000) / 10_000;
      const current = merged.get(item.chunkId);
      if (!current) {
        merged.set(item.chunkId, { ...item, score });
        continue;
      }
      current.score = Math.round((current.score + score) * 10_000) / 10_000;
    }
  };
  add(dense, weight);
  add(sparse, 1 - weight);
  return [...merged.values()].sort((left, right) => right.score - left.score).slice(0, topK);
}
