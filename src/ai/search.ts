import {
  applyMove,
  getLegalMoves,
  isKingInCheck,
  oppositeColor,
  type Color,
  type GameState,
  type Move,
  type Piece,
} from '@/engine';
import { computeExpectedHiddenValue, evaluateState, getPieceBaseValue } from './evaluate';

export type AiDifficulty = 'easy' | 'medium' | 'hard';

export interface SearchOptions {
  readonly maxDepth?: number;
  readonly timeLimitMs?: number;
  readonly difficulty?: AiDifficulty;
  readonly viewerColor?: Color;
}

export interface ScoredMove {
  readonly move: Move;
  readonly ucci: string;
  readonly score: number;
  readonly depth: number;
}

const INF = 1_000_000;
const MATE_SCORE = 500_000;

/**
 * Tạo bản sao trạng thái đã ẩn mặt quân úp trước khi AI duyệt cây tìm kiếm:
 * thay actualType của mọi quân đang úp bằng initialSlotType công khai để đảm bảo
 * thuật toán tìm kiếm KHÔNG BAO GIỜ đọc trộm quân bí mật khi giả lập nước đi lật quân.
 */
export function sanitizeStateForSearch(state: GameState): GameState {
  if (state.variant !== 'mystery') return state;
  const sanitizedBoard: (Piece | null)[] = state.board.map((piece) => {
    if (!piece || piece.isRevealed) return piece;
    return {
      ...piece,
      actualType: piece.initialSlotType,
    };
  });

  return {
    ...state,
    board: sanitizedBoard,
  };
}

function scoreMoveForOrdering(
  move: Move,
  state: GameState,
  hiddenExpectedValue: number,
): number {
  let score = 0;

  if (move.captured) {
    const victimVal = move.captured.isRevealed
      ? getPieceBaseValue(move.captured.actualType, state.variant)
      : hiddenExpectedValue;
    const attackerVal = move.piece.isRevealed
      ? getPieceBaseValue(move.piece.actualType, state.variant)
      : hiddenExpectedValue;
    // MVV-LVA: ưu tiên ăn quân lớn bằng quân nhỏ
    score += 10_000 + victimVal * 10 - attackerVal;
  }

  // Khuyến khích lật quân úp ở các ô xuất phát quan trọng
  if (move.revealed) {
    score += 400;
  }

  return score;
}

function orderMoves(moves: Move[], state: GameState, hiddenExpectedValue: number): Move[] {
  return [...moves].sort(
    (a, b) =>
      scoreMoveForOrdering(b, state, hiddenExpectedValue) -
      scoreMoveForOrdering(a, state, hiddenExpectedValue),
  );
}

interface SearchContext {
  readonly deadline: number;
  readonly viewerColor: Color;
  aborted: boolean;
  nodes: number;
}

function negamax(
  state: GameState,
  depth: number,
  alpha: number,
  beta: number,
  ply: number,
  ctx: SearchContext,
): number {
  ctx.nodes += 1;
  if ((ctx.nodes & 255) === 0 && Date.now() >= ctx.deadline) {
    ctx.aborted = true;
    return 0;
  }

  const legalMoves = getLegalMoves(state);
  if (legalMoves.length === 0) {
    // Cả chiếu bí lẫn khốn bí đều là thua ngay lập tức; ưu tiên thắng sớm / thua muộn
    return -(MATE_SCORE - ply);
  }

  if (depth <= 0) {
    const baseEval = evaluateState(state, state.turn, ctx.viewerColor);
    const checkBonus = isKingInCheck(state.board, oppositeColor(state.turn), state.variant)
      ? 25
      : 0;
    return baseEval + checkBonus;
  }

  const hiddenVal =
    state.variant === 'mystery'
      ? computeExpectedHiddenValue(state, oppositeColor(state.turn), ctx.viewerColor)
      : 300;
  const ordered = orderMoves(legalMoves, state, hiddenVal);

  let best = -INF;
  let currentAlpha = alpha;

  for (const move of ordered) {
    const nextState = applyMove(state, move);
    const val = -negamax(nextState, depth - 1, -beta, -currentAlpha, ply + 1, ctx);
    if (ctx.aborted) return 0;

    if (val > best) {
      best = val;
    }
    if (val > currentAlpha) {
      currentAlpha = val;
    }
    if (currentAlpha >= beta) {
      break;
    }
  }

  return best;
}

function resolveDifficultyConfig(options?: SearchOptions): {
  readonly maxDepth: number;
  readonly timeLimitMs: number;
  readonly jitter: number;
} {
  const difficulty = options?.difficulty ?? 'medium';
  const presets: Record<
    AiDifficulty,
    { readonly maxDepth: number; readonly timeLimitMs: number; readonly jitter: number }
  > = {
    easy: { maxDepth: 2, timeLimitMs: 250, jitter: 45 },
    medium: { maxDepth: 3, timeLimitMs: 550, jitter: 0 },
    hard: { maxDepth: 4, timeLimitMs: 950, jitter: 0 },
  };
  const preset = presets[difficulty];
  return {
    maxDepth: options?.maxDepth ?? preset.maxDepth,
    timeLimitMs: options?.timeLimitMs ?? preset.timeLimitMs,
    jitter: options?.difficulty === 'easy' ? preset.jitter : 0,
  };
}

/**
 * Tìm top `count` nước đi tốt nhất trong giới hạn thời gian bằng Iterative Deepening + Alpha-Beta.
 * Luôn trả về các đối tượng Move gắn với state gốc (không mất thông tin actualType khi thực thi).
 */
export function suggestTopMoves(
  state: GameState,
  count = 3,
  options?: SearchOptions,
): ScoredMove[] {
  const realLegalMoves = getLegalMoves(state);
  if (realLegalMoves.length === 0) return [];

  const moveByUcci = new Map<string, Move>();
  for (const m of realLegalMoves) {
    moveByUcci.set(m.ucci, m);
  }

  const safeState = sanitizeStateForSearch(state);
  const viewerColor = options?.viewerColor ?? state.turn;
  const { maxDepth, timeLimitMs, jitter } = resolveDifficultyConfig(options);
  const deadline = Date.now() + Math.max(50, timeLimitMs);

  const hiddenVal =
    safeState.variant === 'mystery'
      ? computeExpectedHiddenValue(safeState, oppositeColor(safeState.turn), viewerColor)
      : 300;
  let orderedRootMoves = orderMoves(getLegalMoves(safeState), safeState, hiddenVal);

  let bestResults: ScoredMove[] = orderedRootMoves.slice(0, count).map((m) => ({
    move: moveByUcci.get(m.ucci) ?? m,
    ucci: m.ucci,
    score: 0,
    depth: 0,
  }));

  for (let depth = 1; depth <= maxDepth; depth += 1) {
    const ctx: SearchContext = {
      deadline,
      viewerColor,
      aborted: false,
      nodes: 0,
    };

    const currentScores: ScoredMove[] = [];

    for (const move of orderedRootMoves) {
      const nextState = applyMove(safeState, move);
      const score = -negamax(nextState, depth - 1, -INF, INF, 1, ctx);
      if (ctx.aborted) break;

      currentScores.push({
        move: moveByUcci.get(move.ucci) ?? move,
        ucci: move.ucci,
        score,
        depth,
      });
    }

    if (ctx.aborted && depth > 1) {
      break;
    }

    if (currentScores.length > 0) {
      currentScores.sort((a, b) => b.score - a.score);
      bestResults = currentScores.slice(0, Math.max(1, count));
      // Sắp xếp lại danh sách root moves cho vòng iterative deepening kế tiếp
      orderedRootMoves = currentScores.map((entry) => {
        const match = orderedRootMoves.find((m) => m.ucci === entry.ucci);
        return match ?? entry.move;
      });
    }

    if (Date.now() >= deadline) {
      break;
    }
  }

  if (jitter > 0 && bestResults.length > 1) {
    // Mức dễ: chọn linh hoạt trong top nước sát điểm nhau để tạo cảm giác tự nhiên
    const topScore = bestResults[0]!.score;
    const closeCandidates = bestResults.filter((m) => topScore - m.score <= jitter);
    if (closeCandidates.length > 1) {
      const pickedIndex = Math.floor(Math.random() * closeCandidates.length);
      const picked = closeCandidates[pickedIndex]!;
      const rest = bestResults.filter((m) => m.ucci !== picked.ucci);
      return [picked, ...rest].slice(0, count);
    }
  }

  return bestResults;
}

/** Trả về 1 nước đi tốt nhất cho AI bot */
export function getBestMove(state: GameState, options?: SearchOptions): ScoredMove | null {
  const top = suggestTopMoves(state, 1, options);
  return top[0] ?? null;
}
