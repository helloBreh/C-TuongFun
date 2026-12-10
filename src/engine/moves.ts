import { BOARD_SIZE, oppositeColor } from './constants';
import {
  fromIndex,
  hasCrossedRiver,
  isInPalace,
  isOnBoard,
  isOwnHalf,
  moveToUcci,
  parseUcciMove,
  toIndex,
} from './coordinates';
import type {
  Color,
  GameState,
  GameVariant,
  Move,
  MoveIllegalReason,
  MoveValidationResult,
  Piece,
  PieceType,
} from './types';

const ORTHO_DIRS: readonly (readonly [number, number])[] = [
  [-1, 0],
  [1, 0],
  [0, -1],
  [0, 1],
];

const DIAG_DIRS: readonly (readonly [number, number])[] = [
  [-1, -1],
  [-1, 1],
  [1, -1],
  [1, 1],
];

interface HorseStep {
  readonly dr: number;
  readonly dc: number;
  readonly legDr: number;
  readonly legDc: number;
}

const HORSE_STEPS: readonly HorseStep[] = [
  { dr: -2, dc: -1, legDr: -1, legDc: 0 },
  { dr: -2, dc: 1, legDr: -1, legDc: 0 },
  { dr: 2, dc: -1, legDr: 1, legDc: 0 },
  { dr: 2, dc: 1, legDr: 1, legDc: 0 },
  { dr: -1, dc: -2, legDr: 0, legDc: -1 },
  { dr: 1, dc: -2, legDr: 0, legDc: -1 },
  { dr: -1, dc: 2, legDr: 0, legDc: 1 },
  { dr: 1, dc: 2, legDr: 0, legDc: 1 },
];

/** Trả về vai trò di chuyển hiện hành của quân (úp -> theo ô xuất phát; ngửa -> quân thật) */
export function getEffectivePieceType(piece: Piece): PieceType {
  return piece.isRevealed ? piece.actualType : piece.initialSlotType;
}

/**
 * Trong Cờ Tướng Úp, Sĩ và Tượng sau khi lật được giải phóng khỏi cung và sông.
 */
export function isPieceLiberated(piece: Piece, variant: GameVariant): boolean {
  return variant === 'mystery' && piece.isRevealed;
}

export function findKingIndex(board: readonly (Piece | null)[], color: Color): number {
  for (let i = 0; i < BOARD_SIZE; i += 1) {
    const piece = board[i];
    if (piece && piece.color === color && piece.actualType === 'K') {
      return i;
    }
  }
  return -1;
}

/** Kiểm tra luật lộ mặt Tướng (hai Tướng cùng cột và không có quân nào chắn giữa) */
export function areKingsFacing(board: readonly (Piece | null)[]): boolean {
  const redKingIdx = findKingIndex(board, 'red');
  const blackKingIdx = findKingIndex(board, 'black');
  if (redKingIdx === -1 || blackKingIdx === -1) return false;

  const redPos = fromIndex(redKingIdx);
  const blackPos = fromIndex(blackKingIdx);
  if (redPos.col !== blackPos.col) return false;

  const col = redPos.col;
  const startRow = Math.min(redPos.row, blackPos.row) + 1;
  const endRow = Math.max(redPos.row, blackPos.row);

  for (let row = startRow; row < endRow; row += 1) {
    if (board[toIndex(row, col)] !== null) {
      return false;
    }
  }
  return true;
}

/** Kiểm tra ô targetIdx có đang bị bất kỳ quân nào của attackerColor tấn công hay không */
export function isSquareAttackedBy(
  board: readonly (Piece | null)[],
  targetIdx: number,
  attackerColor: Color,
  variant: GameVariant,
): boolean {
  const { row: tr, col: tc } = fromIndex(targetIdx);

  // 1. Tấn công trực giao: Xe (R), Pháo (C), Tướng (K kề 1 ô), Tốt (P)
  for (const [dr, dc] of ORTHO_DIRS) {
    let r = tr + dr;
    let c = tc + dc;
    let dist = 1;
    let screens = 0;

    while (isOnBoard(r, c)) {
      const p = board[toIndex(r, c)];
      if (p) {
        if (screens === 0) {
          if (p.color === attackerColor) {
            const eff = getEffectivePieceType(p);
            if (eff === 'R') return true;
            if (dist === 1 && eff === 'K') return true;
            if (dist === 1 && eff === 'P') {
              // Quân Đỏ tiến lên (row giảm): đứng ở tr+1 tấn công tr
              // Quân Đen tiến xuống (row tăng): đứng ở tr-1 tấn công tr
              const forwardMatch =
                attackerColor === 'red' ? r === tr + 1 && c === tc : r === tr - 1 && c === tc;
              const sidewaysMatch = r === tr && hasCrossedRiver(r, attackerColor);
              if (forwardMatch || sidewaysMatch) return true;
            }
          }
          screens = 1;
        } else {
          if (p.color === attackerColor && getEffectivePieceType(p) === 'C') {
            return true;
          }
          break;
        }
      }
      r += dr;
      c += dc;
      dist += 1;
    }
  }

  // 2. Tấn công của Mã (N) — kiểm tra chân cản nằm kề quân Mã
  for (const step of HORSE_STEPS) {
    const hr = tr + step.dr;
    const hc = tc + step.dc;
    if (!isOnBoard(hr, hc)) continue;
    const p = board[toIndex(hr, hc)];
    if (!p || p.color !== attackerColor || getEffectivePieceType(p) !== 'N') continue;

    // Chân Mã là ô nằm cách quân Mã 1 bước theo trục dài hơn hướng về target
    const legR = Math.abs(step.dr) === 2 ? hr - Math.sign(step.dr) : hr;
    const legC = Math.abs(step.dc) === 2 ? hc - Math.sign(step.dc) : hc;
    if (board[toIndex(legR, legC)] === null) {
      return true;
    }
  }

  // 3. Tấn công của Sĩ (A) — đặc biệt quan trọng trong Cờ Tướng Úp khi Sĩ đã ra khỏi cung
  for (const [dr, dc] of DIAG_DIRS) {
    const ar = tr + dr;
    const ac = tc + dc;
    if (!isOnBoard(ar, ac)) continue;
    const p = board[toIndex(ar, ac)];
    if (!p || p.color !== attackerColor || getEffectivePieceType(p) !== 'A') continue;

    if (isPieceLiberated(p, variant) || isInPalace(tr, tc, attackerColor)) {
      return true;
    }
  }

  // 4. Tấn công của Tượng (B) — trong Cờ Tướng Úp Tượng lật có thể vượt sông chiếu Tướng
  for (const [dr, dc] of DIAG_DIRS) {
    const br = tr + dr * 2;
    const bc = tc + dc * 2;
    if (!isOnBoard(br, bc)) continue;
    const p = board[toIndex(br, bc)];
    if (!p || p.color !== attackerColor || getEffectivePieceType(p) !== 'B') continue;

    const eyeR = tr + dr;
    const eyeC = tc + dc;
    if (board[toIndex(eyeR, eyeC)] !== null) continue;

    if (isPieceLiberated(p, variant) || isOwnHalf(tr, attackerColor)) {
      return true;
    }
  }

  return false;
}

export function isKingInCheck(
  board: readonly (Piece | null)[],
  color: Color,
  variant: GameVariant,
): boolean {
  const kingIdx = findKingIndex(board, color);
  if (kingIdx === -1) return false;
  return isSquareAttackedBy(board, kingIdx, oppositeColor(color), variant);
}

/** Tạo danh sách chỉ số ô đích giả hợp lệ (chưa kiểm tra tự chiếu / lộ mặt Tướng) */
export function generatePseudoLegalTargets(
  board: readonly (Piece | null)[],
  fromIdx: number,
  variant: GameVariant,
): number[] {
  const piece = board[fromIdx];
  if (!piece) return [];

  const { row, col } = fromIndex(fromIdx);
  const color = piece.color;
  const eff = getEffectivePieceType(piece);
  const liberated = isPieceLiberated(piece, variant);
  const targets: number[] = [];

  switch (eff) {
    case 'K': {
      for (const [dr, dc] of ORTHO_DIRS) {
        const nr = row + dr;
        const nc = col + dc;
        if (!isInPalace(nr, nc, color)) continue;
        const target = board[toIndex(nr, nc)];
        if (!target || target.color !== color) {
          targets.push(toIndex(nr, nc));
        }
      }
      break;
    }

    case 'A': {
      for (const [dr, dc] of DIAG_DIRS) {
        const nr = row + dr;
        const nc = col + dc;
        if (!isOnBoard(nr, nc)) continue;
        if (!liberated && !isInPalace(nr, nc, color)) continue;
        const target = board[toIndex(nr, nc)];
        if (!target || target.color !== color) {
          targets.push(toIndex(nr, nc));
        }
      }
      break;
    }

    case 'B': {
      for (const [dr, dc] of DIAG_DIRS) {
        const nr = row + dr * 2;
        const nc = col + dc * 2;
        if (!isOnBoard(nr, nc)) continue;
        if (!liberated && !isOwnHalf(nr, color)) continue;
        if (board[toIndex(row + dr, col + dc)] !== null) continue;
        const target = board[toIndex(nr, nc)];
        if (!target || target.color !== color) {
          targets.push(toIndex(nr, nc));
        }
      }
      break;
    }

    case 'N': {
      for (const step of HORSE_STEPS) {
        const nr = row + step.dr;
        const nc = col + step.dc;
        if (!isOnBoard(nr, nc)) continue;
        if (board[toIndex(row + step.legDr, col + step.legDc)] !== null) continue;
        const target = board[toIndex(nr, nc)];
        if (!target || target.color !== color) {
          targets.push(toIndex(nr, nc));
        }
      }
      break;
    }

    case 'R': {
      for (const [dr, dc] of ORTHO_DIRS) {
        let nr = row + dr;
        let nc = col + dc;
        while (isOnBoard(nr, nc)) {
          const idx = toIndex(nr, nc);
          const target = board[idx];
          if (!target) {
            targets.push(idx);
          } else {
            if (target.color !== color) targets.push(idx);
            break;
          }
          nr += dr;
          nc += dc;
        }
      }
      break;
    }

    case 'C': {
      for (const [dr, dc] of ORTHO_DIRS) {
        let nr = row + dr;
        let nc = col + dc;
        let jumped = false;
        while (isOnBoard(nr, nc)) {
          const idx = toIndex(nr, nc);
          const target = board[idx];
          if (!jumped) {
            if (!target) {
              targets.push(idx);
            } else {
              jumped = true;
            }
          } else if (target) {
            if (target.color !== color) targets.push(idx);
            break;
          }
          nr += dr;
          nc += dc;
        }
      }
      break;
    }

    case 'P': {
      const forwardRow = row + (color === 'red' ? -1 : 1);
      if (isOnBoard(forwardRow, col)) {
        const idx = toIndex(forwardRow, col);
        const target = board[idx];
        if (!target || target.color !== color) {
          targets.push(idx);
        }
      }
      if (hasCrossedRiver(row, color)) {
        for (const dc of [-1, 1] as const) {
          const nc = col + dc;
          if (!isOnBoard(row, nc)) continue;
          const idx = toIndex(row, nc);
          const target = board[idx];
          if (!target || target.color !== color) {
            targets.push(idx);
          }
        }
      }
      break;
    }
  }

  return targets;
}

function buildMoveObject(
  board: readonly (Piece | null)[],
  fromIdx: number,
  toIdx: number,
): Move {
  const piece = board[fromIdx]!;
  const captured = board[toIdx] ?? null;
  const revealed = !piece.isRevealed;
  return {
    from: fromIdx,
    to: toIdx,
    ucci: moveToUcci(fromIdx, toIdx),
    piece,
    captured,
    revealed,
    revealedType: revealed ? piece.actualType : null,
  };
}

/**
 * Kiểm tra xem sau khi thực hiện nước đi from -> to, Tướng của bên đi có an toàn không
 * (không lộ mặt Tướng và không bị chiếu).
 */
export function isMoveSafeForKing(
  board: readonly (Piece | null)[],
  fromIdx: number,
  toIdx: number,
  color: Color,
  variant: GameVariant,
): { readonly safe: boolean; readonly reason?: 'FLYING_GENERAL' | 'LEAVES_KING_IN_CHECK' } {
  const moving = board[fromIdx];
  if (!moving) return { safe: false };

  const nextBoard = board.slice();
  nextBoard[fromIdx] = null;
  nextBoard[toIdx] = moving.isRevealed ? moving : { ...moving, isRevealed: true };

  if (areKingsFacing(nextBoard)) {
    return { safe: false, reason: 'FLYING_GENERAL' };
  }
  if (isKingInCheck(nextBoard, color, variant)) {
    return { safe: false, reason: 'LEAVES_KING_IN_CHECK' };
  }
  return { safe: true };
}

/** Sinh toàn bộ nước đi hợp lệ cho bên đang tới lượt (hoặc cho một ô cụ thể) */
export function getLegalMoves(state: GameState, fromSquareIdx?: number): Move[] {
  const moves: Move[] = [];

  if (fromSquareIdx !== undefined) {
    const piece = state.board[fromSquareIdx];
    if (!piece || piece.color !== state.turn) return moves;
    const targets = generatePseudoLegalTargets(state.board, fromSquareIdx, state.variant);
    for (const toIdx of targets) {
      if (isMoveSafeForKing(state.board, fromSquareIdx, toIdx, state.turn, state.variant).safe) {
        moves.push(buildMoveObject(state.board, fromSquareIdx, toIdx));
      }
    }
    return moves;
  }

  for (let i = 0; i < BOARD_SIZE; i += 1) {
    const piece = state.board[i];
    if (!piece || piece.color !== state.turn) continue;
    const targets = generatePseudoLegalTargets(state.board, i, state.variant);
    for (const toIdx of targets) {
      if (isMoveSafeForKing(state.board, i, toIdx, state.turn, state.variant).safe) {
        moves.push(buildMoveObject(state.board, i, toIdx));
      }
    }
  }

  return moves;
}

/** Phân tích lý do chi tiết vì sao một nước đi vi phạm luật hình học của quân cờ */
function diagnoseGeometryError(
  board: readonly (Piece | null)[],
  piece: Piece,
  fromIdx: number,
  toIdx: number,
  variant: GameVariant,
): MoveIllegalReason {
  const { row: fr, col: fc } = fromIndex(fromIdx);
  const { row: tr, col: tc } = fromIndex(toIdx);
  const dr = tr - fr;
  const dc = tc - fc;
  const absDr = Math.abs(dr);
  const absDc = Math.abs(dc);
  const eff = getEffectivePieceType(piece);
  const liberated = isPieceLiberated(piece, variant);
  const target = board[toIdx];

  switch (eff) {
    case 'K':
      if (absDr + absDc !== 1) return 'INVALID_PATTERN';
      if (!isInPalace(tr, tc, piece.color)) return 'OUT_OF_PALACE';
      return 'INVALID_PATTERN';

    case 'A':
      if (absDr !== 1 || absDc !== 1) return 'INVALID_PATTERN';
      if (!liberated && !isInPalace(tr, tc, piece.color)) return 'OUT_OF_PALACE';
      return 'INVALID_PATTERN';

    case 'B':
      if (absDr !== 2 || absDc !== 2) return 'INVALID_PATTERN';
      if (!liberated && !isOwnHalf(tr, piece.color)) return 'CANNOT_CROSS_RIVER';
      if (board[toIndex(fr + dr / 2, fc + dc / 2)] !== null) return 'BLOCKED_ELEPHANT_EYE';
      return 'INVALID_PATTERN';

    case 'N':
      if (!((absDr === 2 && absDc === 1) || (absDr === 1 && absDc === 2))) {
        return 'INVALID_PATTERN';
      }
      {
        const legR = absDr === 2 ? fr + Math.sign(dr) : fr;
        const legC = absDc === 2 ? fc + Math.sign(dc) : fc;
        if (board[toIndex(legR, legC)] !== null) return 'BLOCKED_HORSE_LEG';
      }
      return 'INVALID_PATTERN';

    case 'R': {
      if (dr !== 0 && dc !== 0) return 'INVALID_PATTERN';
      return 'INVALID_PATTERN';
    }

    case 'C': {
      if (dr !== 0 && dc !== 0) return 'INVALID_PATTERN';
      const stepR = Math.sign(dr);
      const stepC = Math.sign(dc);
      let between = 0;
      let r = fr + stepR;
      let c = fc + stepC;
      while (r !== tr || c !== tc) {
        if (board[toIndex(r, c)] !== null) between += 1;
        r += stepR;
        c += stepC;
      }
      if (target && between !== 1) return 'CANNON_NEEDS_SCREEN';
      if (!target && between > 0) return 'CANNON_BLOCKED';
      return 'INVALID_PATTERN';
    }

    case 'P': {
      const forwardDir = piece.color === 'red' ? -1 : 1;
      if (dr === -forwardDir && dc === 0) return 'PAWN_BACKWARD';
      if (dr === 0 && absDc === 1 && !hasCrossedRiver(fr, piece.color)) {
        return 'PAWN_SIDEWAYS_BEFORE_RIVER';
      }
      return 'INVALID_PATTERN';
    }
  }
}

/**
 * Kiểm tra hợp lệ một nước đi dạng UCCI (ví dụ "h2e2") và trả về lý do chi tiết nếu sai luật.
 */
export function validateUcciMove(state: GameState, ucci: string): MoveValidationResult {
  const parsed = parseUcciMove(ucci);
  if (!parsed) {
    return { valid: false, reason: 'INVALID_FORMAT' };
  }
  const { from, to } = parsed;
  if (from === to) {
    return { valid: false, reason: 'SAME_SQUARE' };
  }

  const piece = state.board[from];
  if (!piece) {
    return { valid: false, reason: 'NO_PIECE' };
  }
  if (piece.color !== state.turn) {
    return { valid: false, reason: 'WRONG_TURN' };
  }

  const target = state.board[to];
  if (target && target.color === state.turn) {
    return { valid: false, reason: 'OWN_PIECE_TARGET' };
  }

  const pseudoTargets = generatePseudoLegalTargets(state.board, from, state.variant);
  if (!pseudoTargets.includes(to)) {
    return {
      valid: false,
      reason: diagnoseGeometryError(state.board, piece, from, to, state.variant),
    };
  }

  const safety = isMoveSafeForKing(state.board, from, to, state.turn, state.variant);
  if (!safety.safe) {
    return {
      valid: false,
      reason: safety.reason ?? 'LEAVES_KING_IN_CHECK',
    };
  }

  return {
    valid: true,
    move: buildMoveObject(state.board, from, to),
  };
}
