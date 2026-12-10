import type { GameState } from '@/engine';
import { getBestMove, suggestTopMoves, type ScoredMove, type SearchOptions } from './search';

export interface AiWorkerRequest {
  readonly id: number;
  readonly kind: 'best' | 'hint';
  readonly state: GameState;
  readonly count?: number;
  readonly options?: SearchOptions;
}

export interface AiWorkerResponse {
  readonly id: number;
  readonly best: ScoredMove | null;
  readonly suggestions: readonly ScoredMove[];
}

const workerScope = self as unknown as {
  onmessage: ((event: MessageEvent<AiWorkerRequest>) => void) | null;
  postMessage: (message: AiWorkerResponse) => void;
};

workerScope.onmessage = (event: MessageEvent<AiWorkerRequest>) => {
  const { id, kind, state, count, options } = event.data;

  if (kind === 'best') {
    const best = getBestMove(state, options);
    workerScope.postMessage({
      id,
      best,
      suggestions: best ? [best] : [],
    });
    return;
  }

  const suggestions = suggestTopMoves(state, count ?? 1, options);
  workerScope.postMessage({
    id,
    best: suggestions[0] ?? null,
    suggestions,
  });
};
