import {
  BLACK_KING_START,
  BLACK_MYSTERY_SLOTS,
  BOARD_SIZE,
  MYSTERY_PIECE_POOL,
  RED_KING_START,
  RED_MYSTERY_SLOTS,
  STANDARD_INITIAL_FEN,
  oppositeColor,
} from './constants';
import { toIndex } from './coordinates';
import { boardPositionKey, parseFen } from './fen';
import { getLegalMoves, isKingInCheck, validateUcciMove } from './moves';
import type {
  Color,
  GameState,
  GameStatus,
  Move,
  Piece,
  PieceType,
  PublicPiece,
} from './types';

/** Bộ sinh số ngẫu nhiên quyết định (Mulberry32) giúp test có thể tái lập 100% */
export function createSeededRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shufflePool(rng: () => number): PieceType[] {
  const pool = [...MYSTERY_PIECE_POOL];
  for (let i = pool.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = pool[i]!;
    pool[i] = pool[j]!;
    pool[j] = tmp;
  }
  return pool;
}

/**
 * Khởi tạo ván Cờ Tướng Úp (Mystery Xiangqi) mới:
 * - Hai quân Tướng đặt ngửa tại vị trí chuẩn.
 * - 15 quân còn lại mỗi bên được xáo trộn độc lập và đặt úp trên 15 ô xuất phát.
 */
export function createMysteryGameState(rng: () => number = Math.random): GameState {
  const board: (Piece | null)[] = new Array<Piece | null>(BOARD_SIZE).fill(null);

  board[toIndex(RED_KING_START.row, RED_KING_START.col)] = {
    id: 'r-K-0',
    color: 'red',
    actualType: 'K',
    initialSlotType: 'K',
    isRevealed: true,
  };

  board[toIndex(BLACK_KING_START.row, BLACK_KING_START.col)] = {
    id: 'b-K-0',
    color: 'black',
    actualType: 'K',
    initialSlotType: 'K',
    isRevealed: true,
  };

  const redPool = shufflePool(rng);
  RED_MYSTERY_SLOTS.forEach((slot, idx) => {
    board[toIndex(slot.row, slot.col)] = {
      id: `r-m-${idx + 1}`,
      color: 'red',
      actualType: redPool[idx]!,
      initialSlotType: slot.slotType,
      isRevealed: false,
    };
  });

  const blackPool = shufflePool(rng);
  BLACK_MYSTERY_SLOTS.forEach((slot, idx) => {
    board[toIndex(slot.row, slot.col)] = {
      id: `b-m-${idx + 1}`,
      color: 'black',
      actualType: blackPool[idx]!,
      initialSlotType: slot.slotType,
      isRevealed: false,
    };
  });

  const posKey = boardPositionKey(board, 'red');

  return {
    variant: 'mystery',
    board,
    turn: 'red',
    moveNumber: 1,
    halfMoveClock: 0,
    capturedByRed: [],
    capturedByBlack: [],
    lastMove: null,
    positionCounts: { [posKey]: 1 },
  };
}

/** Khởi tạo ván Cờ Tướng truyền thống (toàn bộ quân đều ngửa) */
export function createStandardGameState(): GameState {
  const parsed = parseFen(STANDARD_INITIAL_FEN);
  if (!parsed.ok) {
    throw new Error(`Không thể khởi tạo FEN chuẩn: ${parsed.error}`);
  }
  return parsed.state;
}

/**
 * Thực hiện nước đi một cách BẤT BIẾN (trả về GameState mới, không mutate state cũ).
 * Nếu quân đi đang úp, nó sẽ tự động lật ngửa thành actualType tại ô đích.
 */
export function applyMove(state: GameState, move: Move): GameState {
  const nextBoard = state.board.slice();
  const movingPiece = nextBoard[move.from];
  if (!movingPiece) {
    throw new Error(`Không có quân tại ô xuất phát ${move.from}`);
  }

  const capturedPiece = nextBoard[move.to] ?? null;
  const landedPiece: Piece = movingPiece.isRevealed
    ? movingPiece
    : { ...movingPiece, isRevealed: true };

  nextBoard[move.from] = null;
  nextBoard[move.to] = landedPiece;

  const nextTurn = oppositeColor(state.turn);
  const nextMoveNumber = state.turn === 'black' ? state.moveNumber + 1 : state.moveNumber;
  const resetsClock = capturedPiece !== null || !movingPiece.isRevealed;
  const nextHalfMoveClock = resetsClock ? 0 : state.halfMoveClock + 1;

  const capturedByRed =
    capturedPiece && state.turn === 'red'
      ? [...state.capturedByRed, capturedPiece]
      : state.capturedByRed;

  const capturedByBlack =
    capturedPiece && state.turn === 'black'
      ? [...state.capturedByBlack, capturedPiece]
      : state.capturedByBlack;

  const nextPosKey = boardPositionKey(nextBoard, nextTurn);
  const nextPositionCounts: Record<string, number> = {
    ...state.positionCounts,
    [nextPosKey]: (state.positionCounts[nextPosKey] ?? 0) + 1,
  };

  return {
    variant: state.variant,
    board: nextBoard,
    turn: nextTurn,
    moveNumber: nextMoveNumber,
    halfMoveClock: nextHalfMoveClock,
    capturedByRed,
    capturedByBlack,
    lastMove: move,
    positionCounts: nextPositionCounts,
  };
}

/** Thực hiện nước đi từ chuỗi UCCI; trả về null nếu không hợp lệ */
export function applyUcciMove(
  state: GameState,
  ucci: string,
): { readonly state: GameState; readonly move: Move } | null {
  const result = validateUcciMove(state, ucci);
  if (!result.valid || !result.move) return null;
  return {
    state: applyMove(state, result.move),
    move: result.move,
  };
}

/** Đánh giá trạng thái hiện tại của ván cờ (đang chơi, chiếu, chiếu bí, khốn bí, hòa) */
export function getGameStatus(state: GameState): GameStatus {
  const legalMoves = getLegalMoves(state);
  const inCheck = isKingInCheck(state.board, state.turn, state.variant);

  if (legalMoves.length === 0) {
    return inCheck ? 'checkmate' : 'stalemate';
  }

  if (state.halfMoveClock >= 120) {
    return 'draw_sixty_move';
  }

  const currentKey = boardPositionKey(state.board, state.turn);
  if ((state.positionCounts[currentKey] ?? 0) >= 3) {
    return 'draw_repetition';
  }

  return inCheck ? 'check' : 'playing';
}

/** Xác định bên thắng cuộc (trong Cờ Tướng, cả chiếu bí và khốn bí đều khiến bên không có nước đi thua) */
export function getWinner(state: GameState, status?: GameStatus): Color | null {
  const currentStatus = status ?? getGameStatus(state);
  if (currentStatus === 'checkmate' || currentStatus === 'stalemate') {
    return oppositeColor(state.turn);
  }
  return null;
}

/**
 * Tính tập quân ẩn còn lại có thể xuất hiện của một phe (dựa chỉ trên thông tin công khai
 * + các quân úp đối phương mà phe viewer đã ăn được nếu cung cấp viewerColor).
 * Dùng cho AI đánh giá kỳ vọng công bằng và bảng thống kê quân úp trên UI.
 */
export function getRemainingHiddenPool(
  state: GameState,
  targetColor: Color,
  viewerColor?: Color,
): Record<Exclude<PieceType, 'K'>, number> {
  const pool: Record<Exclude<PieceType, 'K'>, number> = {
    R: 2,
    N: 2,
    B: 2,
    A: 2,
    C: 2,
    P: 5,
  };

  const subtract = (type: PieceType): void => {
    if (type !== 'K' && pool[type] > 0) {
      pool[type] -= 1;
    }
  };

  // Trừ các quân đã lật trên bàn
  for (const piece of state.board) {
    if (piece && piece.color === targetColor && piece.isRevealed) {
      subtract(piece.actualType);
    }
  }

  // Trừ các quân bị ăn mà người xem biết danh tính
  const capturedOfTarget =
    targetColor === 'black' ? state.capturedByRed : state.capturedByBlack;
  const capturerColor = oppositeColor(targetColor);

  for (const captured of capturedOfTarget) {
    // Nếu quân bị ăn lúc đang ngửa (cả 2 đều thấy), hoặc người xem chính là người ăn quân úp đó
    if (captured.isRevealed || viewerColor === capturerColor) {
      subtract(captured.actualType);
    }
  }

  return pool;
}

/**
 * Chuyển bàn cờ sang dạng công khai an toàn (che toàn bộ actualType của quân úp).
 */
export function toPublicBoard(state: GameState): readonly (PublicPiece | null)[] {
  return state.board.map((piece) => {
    if (!piece) return null;
    return {
      id: piece.id,
      color: piece.color,
      visibleType: piece.isRevealed ? piece.actualType : null,
      initialSlotType: piece.initialSlotType,
      isRevealed: piece.isRevealed,
    };
  });
}
