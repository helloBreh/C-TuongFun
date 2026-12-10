import { BOARD_COLS, BOARD_ROWS, BOARD_SIZE } from './constants';
import { toIndex } from './coordinates';
import type { Color, GameState, GameVariant, Piece, PieceType } from './types';

const VALID_PIECE_CHARS = new Set(['K', 'A', 'B', 'E', 'N', 'H', 'R', 'C', 'P']);

function charToPieceType(ch: string): PieceType | null {
  const upper = ch.toUpperCase();
  if (!VALID_PIECE_CHARS.has(upper)) return null;
  // Hỗ trợ cả ký hiệu E (Elephant) và H (Horse) của một số phần mềm Cờ Tướng
  if (upper === 'E') return 'B';
  if (upper === 'H') return 'N';
  return upper as PieceType;
}

function pieceTypeToChar(type: PieceType, color: Color): string {
  return color === 'red' ? type.toUpperCase() : type.toLowerCase();
}

/**
 * Tạo khóa thế cờ gọn dùng cho đếm lặp nước (threefold repetition).
 * Chỉ dựa trên cấu hình hiện tại (loại quân/trạng thái úp) + lượt đi.
 */
export function boardPositionKey(
  board: readonly (Piece | null)[],
  turn: Color,
): string {
  let out = '';
  for (let row = 0; row < BOARD_ROWS; row += 1) {
    let empty = 0;
    for (let col = 0; col < BOARD_COLS; col += 1) {
      const p = board[toIndex(row, col)];
      if (!p) {
        empty += 1;
      } else {
        if (empty > 0) {
          out += String(empty);
          empty = 0;
        }
        if (p.isRevealed) {
          out += pieceTypeToChar(p.actualType, p.color);
        } else {
          out += `[${pieceTypeToChar(p.initialSlotType, p.color)}?]`;
        }
      }
    }
    if (empty > 0) out += String(empty);
    if (row < BOARD_ROWS - 1) out += '/';
  }
  return `${out} ${turn === 'red' ? 'w' : 'b'}`;
}

/**
 * Xuất trạng thái bàn cờ sang chuỗi FEN.
 * - Với chế độ `standard`: FEN Cờ Tướng chuẩn hoàn toàn tương thích quốc tế.
 * - Với chế độ `mystery`: quân úp được ghi dạng `[slot:actual]` (hoặc `[slot:?]` khi `redactHidden = true`)
 *   kèm hậu tố `m` ở trường thứ 7.
 */
export function toFen(state: GameState, options?: { readonly redactHidden?: boolean }): string {
  const redactHidden = options?.redactHidden ?? false;
  const rows: string[] = [];

  for (let row = 0; row < BOARD_ROWS; row += 1) {
    let rowStr = '';
    let empty = 0;
    for (let col = 0; col < BOARD_COLS; col += 1) {
      const piece = state.board[toIndex(row, col)];
      if (!piece) {
        empty += 1;
        continue;
      }
      if (empty > 0) {
        rowStr += String(empty);
        empty = 0;
      }
      if (piece.isRevealed) {
        rowStr += pieceTypeToChar(piece.actualType, piece.color);
      } else {
        const slotCh = pieceTypeToChar(piece.initialSlotType, piece.color);
        const actualCh = redactHidden
          ? '?'
          : pieceTypeToChar(piece.actualType, piece.color);
        rowStr += `[${slotCh}:${actualCh}]`;
      }
    }
    if (empty > 0) rowStr += String(empty);
    rows.push(rowStr);
  }

  const turnCh = state.turn === 'red' ? 'w' : 'b';
  const base = `${rows.join('/')} ${turnCh} - - ${state.halfMoveClock} ${state.moveNumber}`;
  return state.variant === 'mystery' ? `${base} m` : base;
}

export interface FenParseResult {
  readonly ok: true;
  readonly state: GameState;
}

export interface FenParseError {
  readonly ok: false;
  readonly error: string;
}

/**
 * Parse và kiểm tra nghiêm ngặt chuỗi FEN (cả Cờ Tướng chuẩn và Extended Mystery FEN).
 */
export function parseFen(fen: string): FenParseResult | FenParseError {
  const trimmed = fen.trim();
  if (!trimmed) {
    return { ok: false, error: 'Chuỗi FEN rỗng' };
  }

  const parts = trimmed.split(/\s+/);
  if (parts.length < 2) {
    return { ok: false, error: 'FEN thiếu trường lượt đi' };
  }

  const boardPart = parts[0] ?? '';
  const turnPart = parts[1] ?? '';
  const halfMovePart = parts[4];
  const fullMovePart = parts[5];
  const variantPart = parts[6];

  if (turnPart !== 'w' && turnPart !== 'r' && turnPart !== 'b') {
    return { ok: false, error: `Lượt đi không hợp lệ: "${turnPart}"` };
  }
  const turn: Color = turnPart === 'b' ? 'black' : 'red';

  const halfMoveClock =
    halfMovePart !== undefined ? Number.parseInt(halfMovePart, 10) : 0;
  const moveNumber =
    fullMovePart !== undefined ? Number.parseInt(fullMovePart, 10) : 1;

  if (Number.isNaN(halfMoveClock) || halfMoveClock < 0) {
    return { ok: false, error: 'Bộ đếm nửa nước không hợp lệ' };
  }
  if (Number.isNaN(moveNumber) || moveNumber < 1) {
    return { ok: false, error: 'Số nước đi không hợp lệ' };
  }

  const rankStrings = boardPart.split('/');
  if (rankStrings.length !== BOARD_ROWS) {
    return {
      ok: false,
      error: `FEN phải có đúng ${BOARD_ROWS} hàng, nhận được ${rankStrings.length}`,
    };
  }

  const board: (Piece | null)[] = new Array<Piece | null>(BOARD_SIZE).fill(null);
  let hasMysteryToken = false;
  let redKings = 0;
  let blackKings = 0;
  let idCounter = 1;

  for (let row = 0; row < BOARD_ROWS; row += 1) {
    const rankStr = rankStrings[row] ?? '';
    let col = 0;
    let i = 0;

    while (i < rankStr.length) {
      const ch = rankStr[i] ?? '';

      if (ch >= '1' && ch <= '9') {
        col += Number.parseInt(ch, 10);
        i += 1;
        continue;
      }

      if (ch === '[') {
        const closeIdx = rankStr.indexOf(']', i);
        if (closeIdx === -1) {
          return { ok: false, error: `Thiếu dấu ']' tại hàng ${row}` };
        }
        const token = rankStr.slice(i + 1, closeIdx);
        const colonIdx = token.indexOf(':');
        if (colonIdx !== 1 || token.length !== 3) {
          return { ok: false, error: `Cú pháp quân úp không hợp lệ: "[${token}]"` };
        }
        const slotChar = token[0] ?? '';
        const actualChar = token[2] ?? '';
        const slotType = charToPieceType(slotChar);
        if (!slotType || slotType === 'K') {
          return { ok: false, error: `Ô quân úp không hợp lệ: "${slotChar}"` };
        }
        const color: Color = slotChar === slotChar.toUpperCase() ? 'red' : 'black';

        let actualType: PieceType;
        if (actualChar === '?') {
          // Trường hợp FEN đã ẩn mặt quân úp (chỉ xem công khai)
          actualType = slotType;
        } else {
          const parsedActual = charToPieceType(actualChar);
          if (!parsedActual || parsedActual === 'K') {
            return { ok: false, error: `Quân ẩn không hợp lệ: "${actualChar}"` };
          }
          actualType = parsedActual;
        }

        if (col >= BOARD_COLS) {
          return { ok: false, error: `Vượt quá ${BOARD_COLS} cột tại hàng ${row}` };
        }

        board[toIndex(row, col)] = {
          id: `${color[0]}-m-${idCounter++}`,
          color,
          actualType,
          initialSlotType: slotType,
          isRevealed: false,
        };
        hasMysteryToken = true;
        col += 1;
        i = closeIdx + 1;
        continue;
      }

      const pieceType = charToPieceType(ch);
      if (!pieceType) {
        return { ok: false, error: `Ký tự quân cờ không hợp lệ "${ch}" tại hàng ${row}` };
      }
      if (col >= BOARD_COLS) {
        return { ok: false, error: `Vượt quá ${BOARD_COLS} cột tại hàng ${row}` };
      }

      const color: Color = ch === ch.toUpperCase() ? 'red' : 'black';
      if (pieceType === 'K') {
        if (color === 'red') redKings += 1;
        else blackKings += 1;
      }

      board[toIndex(row, col)] = {
        id: `${color[0]}-${pieceType}-${idCounter++}`,
        color,
        actualType: pieceType,
        initialSlotType: pieceType,
        isRevealed: true,
      };
      col += 1;
      i += 1;
    }

    if (col !== BOARD_COLS) {
      return {
        ok: false,
        error: `Hàng ${row} có ${col} cột, cần đúng ${BOARD_COLS}`,
      };
    }
  }

  if (redKings !== 1 || blackKings !== 1) {
    return {
      ok: false,
      error: `Mỗi bên phải có đúng 1 quân Tướng (Đỏ: ${redKings}, Đen: ${blackKings})`,
    };
  }

  let variant: GameVariant = 'standard';
  if (variantPart === 'm' || variantPart === 'mystery' || hasMysteryToken) {
    variant = 'mystery';
  } else if (variantPart !== undefined && variantPart !== 's' && variantPart !== 'standard') {
    return { ok: false, error: `Biến thể không hợp lệ: "${variantPart}"` };
  }

  const posKey = boardPositionKey(board, turn);

  return {
    ok: true,
    state: {
      variant,
      board,
      turn,
      moveNumber,
      halfMoveClock,
      capturedByRed: [],
      capturedByBlack: [],
      lastMove: null,
      positionCounts: { [posKey]: 1 },
    },
  };
}
