'use client';

import type { GameState } from '@/engine';
import type { AiWorkerRequest, AiWorkerResponse } from './ai.worker';
import { getBestMove, suggestTopMoves, type ScoredMove, type SearchOptions } from './search';

let workerInstance: Worker | null = null;
let workerFailed = false;
let requestCounter = 0;

const pendingResolvers = new Map<
  number,
  {
    readonly resolve: (res: AiWorkerResponse) => void;
    readonly reject: (err: unknown) => void;
  }
>();

function getWorker(): Worker | null {
  if (typeof window === 'undefined' || typeof Worker === 'undefined' || workerFailed) {
    return null;
  }
  if (!workerInstance) {
    try {
      workerInstance = new Worker(new URL('./ai.worker.ts', import.meta.url), {
        type: 'module',
      });
      workerInstance.onmessage = (event: MessageEvent<AiWorkerResponse>) => {
        const entry = pendingResolvers.get(event.data.id);
        if (entry) {
          pendingResolvers.delete(event.data.id);
          entry.resolve(event.data);
        }
      };
      workerInstance.onerror = (err) => {
        workerFailed = true;
        workerInstance?.terminate();
        workerInstance = null;
        for (const [, pending] of pendingResolvers) {
          pending.reject(err);
        }
        pendingResolvers.clear();
      };
    } catch {
      workerFailed = true;
      return null;
    }
  }
  return workerInstance;
}

function dispatchToWorker(
  payload: Omit<AiWorkerRequest, 'id'>,
): Promise<AiWorkerResponse> {
  const worker = getWorker();
  if (!worker) {
    return new Promise((resolve) => {
      window.setTimeout(() => {
        if (payload.kind === 'best') {
          const best = getBestMove(payload.state, payload.options);
          resolve({ id: 0, best, suggestions: best ? [best] : [] });
        } else {
          const suggestions = suggestTopMoves(
            payload.state,
            payload.count ?? 1,
            payload.options,
          );
          resolve({ id: 0, best: suggestions[0] ?? null, suggestions });
        }
      }, 16);
    });
  }

  requestCounter += 1;
  const id = requestCounter;

  return new Promise<AiWorkerResponse>((resolve, reject) => {
    pendingResolvers.set(id, { resolve, reject });
    worker.postMessage({ ...payload, id } satisfies AiWorkerRequest);
  }).catch(() => {
    // Fallback an toàn nếu Web Worker bị chặn bởi môi trường trình duyệt
    if (payload.kind === 'best') {
      const best = getBestMove(payload.state, payload.options);
      return { id, best, suggestions: best ? [best] : [] };
    }
    const suggestions = suggestTopMoves(
      payload.state,
      payload.count ?? 1,
      payload.options,
    );
    return { id, best: suggestions[0] ?? null, suggestions };
  });
}

/** Tính nước đi tốt nhất của AI trên luồng nền (không làm đơ animation giao diện) */
export async function requestAiBestMove(
  state: GameState,
  options?: SearchOptions,
): Promise<ScoredMove | null> {
  const res = await dispatchToWorker({ kind: 'best', state, options });
  return res.best;
}

/** Tính nước đi gợi ý trên luồng nền */
export async function requestAiSuggestions(
  state: GameState,
  count = 1,
  options?: SearchOptions,
): Promise<readonly ScoredMove[]> {
  const res = await dispatchToWorker({ kind: 'hint', state, count, options });
  return res.suggestions;
}
