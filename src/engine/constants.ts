import type { Color, PieceType } from './types';

export const BOARD_ROWS = 10;
export const BOARD_COLS = 9;
export const BOARD_SIZE = BOARD_ROWS * BOARD_COLS;

/** FEN thế cờ ban đầu chuẩn Cờ Tướng truyền thống */
export const STANDARD_INITIAL_FEN =
  'rnbakabnr/9/1c5c1/p1p1p1p1p/9/9/P1P1P1P1P/1C5C1/9/RNBAKABNR w - - 0 1';

/** Danh sách 15 quân úp của mỗi bên (không tính Tướng) */
export const MYSTERY_PIECE_POOL: readonly PieceType[] = [
  'R',
  'R',
  'N',
  'N',
  'B',
  'B',
  'A',
  'A',
  'C',
  'C',
  'P',
  'P',
  'P',
  'P',
  'P',
];

export interface InitialSlot {
  readonly row: number;
  readonly col: number;
  readonly slotType: PieceType;
}

/** 15 ô xuất phát của các quân úp bên Đỏ (không tính Tướng tại row 9, col 4) */
export const RED_MYSTERY_SLOTS: readonly InitialSlot[] = [
  { row: 9, col: 0, slotType: 'R' },
  { row: 9, col: 1, slotType: 'N' },
  { row: 9, col: 2, slotType: 'B' },
  { row: 9, col: 3, slotType: 'A' },
  { row: 9, col: 5, slotType: 'A' },
  { row: 9, col: 6, slotType: 'B' },
  { row: 9, col: 7, slotType: 'N' },
  { row: 9, col: 8, slotType: 'R' },
  { row: 7, col: 1, slotType: 'C' },
  { row: 7, col: 7, slotType: 'C' },
  { row: 6, col: 0, slotType: 'P' },
  { row: 6, col: 2, slotType: 'P' },
  { row: 6, col: 4, slotType: 'P' },
  { row: 6, col: 6, slotType: 'P' },
  { row: 6, col: 8, slotType: 'P' },
];

/** 15 ô xuất phát của các quân úp bên Đen (không tính Tướng tại row 0, col 4) */
export const BLACK_MYSTERY_SLOTS: readonly InitialSlot[] = [
  { row: 0, col: 0, slotType: 'R' },
  { row: 0, col: 1, slotType: 'N' },
  { row: 0, col: 2, slotType: 'B' },
  { row: 0, col: 3, slotType: 'A' },
  { row: 0, col: 5, slotType: 'A' },
  { row: 0, col: 6, slotType: 'B' },
  { row: 0, col: 7, slotType: 'N' },
  { row: 0, col: 8, slotType: 'R' },
  { row: 2, col: 1, slotType: 'C' },
  { row: 2, col: 7, slotType: 'C' },
  { row: 3, col: 0, slotType: 'P' },
  { row: 3, col: 2, slotType: 'P' },
  { row: 3, col: 4, slotType: 'P' },
  { row: 3, col: 6, slotType: 'P' },
  { row: 3, col: 8, slotType: 'P' },
];

export const RED_KING_START = { row: 9, col: 4 } as const;
export const BLACK_KING_START = { row: 0, col: 4 } as const;

/**
 * Chữ Hán phân biệt Đỏ và Đen theo chuẩn Cờ Tướng truyền thống (khớp 4 ảnh mẫu).
 */
export const PIECE_HANZI: Readonly<Record<Color, Readonly<Record<PieceType, string>>>> = {
  red: {
    K: '帥',
    A: '仕',
    B: '相',
    N: '傌',
    R: '俥',
    C: '炮',
    P: '兵',
  },
  black: {
    K: '将',
    A: '士',
    B: '象',
    N: '馬',
    R: '車',
    C: '砲',
    P: '卒',
  },
};

/** Tên quân tiếng Việt chuẩn */
export const PIECE_NAME_VI: Readonly<Record<PieceType, string>> = {
  K: 'Tướng',
  A: 'Sĩ',
  B: 'Tượng',
  N: 'Mã',
  R: 'Xe',
  C: 'Pháo',
  P: 'Tốt',
};

export function oppositeColor(color: Color): Color {
  return color === 'red' ? 'black' : 'red';
}
