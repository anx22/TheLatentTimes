export const embeddingDimensions = 3072;

export function assertEmbedding(vector: readonly number[]) {
  if (vector.length !== embeddingDimensions || !vector.every(Number.isFinite)
      || !Number.isFinite(Math.hypot(...vector)) || !vector.some(Boolean)) {
    throw new Error(`Expected a finite, nonzero ${embeddingDimensions}-dimensional embedding.`);
  }
}

export function cosineSimilarity(left: readonly number[], right: readonly number[]) {
  assertEmbedding(left);
  assertEmbedding(right);
  const a = Math.hypot(...left);
  const b = Math.hypot(...right);
  return left.reduce((sum, value, i) => sum + (value / a) * (right[i] / b), 0);
}

export type SignalVector = {
  id: string;
  published: string;
  embeddingVersion: string;
  vector: readonly number[];
};

export type SignalSimilarity = {
  signalId: string;
  score: number;
  embeddingVersion: string;
};

export function rankSignalCandidates(
  seed: SignalVector,
  signals: readonly SignalVector[],
  { minimum = 0.74, limit = 12 } = {},
): SignalSimilarity[] {
  return signals
    .filter(signal => signal.id !== seed.id && signal.embeddingVersion === seed.embeddingVersion)
    .map(signal => ({ signal, score: cosineSimilarity(seed.vector, signal.vector) }))
    .filter(({ score }) => score >= minimum)
    .sort((a, b) => b.score - a.score
      || a.signal.published.localeCompare(b.signal.published)
      || a.signal.id.localeCompare(b.signal.id))
    .slice(0, limit)
    .map(({ signal, score }) => ({
      signalId: signal.id, score, embeddingVersion: signal.embeddingVersion,
    }));
}
