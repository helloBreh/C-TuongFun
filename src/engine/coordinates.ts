import { BOARD_COLS, BOARD_ROWS } from './constants';
import type { Color } from './types';

export function toIndex(row: number, col: number): number {
  return row * BOARD_COLS + col;
}

export function fromIndex(index: number): { readonly row: number; readonly col: number } {
  return {
    row: Math.floor(index / BOARD_COLS),
    col: index % BOARD_COLS,
  };
}

export function isOnBoard(row: number, col: number): boolean {
  return row >= 0 && row < BOARD_ROWS && col >= 0 && col < BOARD_COLS;
}

export function isInPalace(row: number, col: number, color: Color): boolean {
  if (col < 3 || col > 5) return false;
  return color === 'red' ? row >= 7 && row <= 9 : row >= 0 && row <= 2;
}

export function isOwnHalf(row: number, color: Color): boolean {
  return color === 'red' ? row >= 5 : row <= 4;
}

export function hasCrossedRiver(row: number, color: Color): boolean {
  return !isOwnHalf(row, color);
}

/**
 * Chuyển chỉ số ô (0..89) sang tọa độ UCCI ("a0".."i9").
 * Cột 0..8 -> 'a'..'i', Hàng 0..9 -> '9'..'0'.
 */
export function indexToUcci(index: number): string {
  const { row, col } = fromIndex(index);
  const file = String.fromCharCode('a'.charCodeAt(0) + col);
  const rank = String(9 - row);
  return `${file}${rank}`;
}

/**
 * Chuyển tọa độ UCCI ("a0".."i9") sang chỉ số ô (0..89), trả null nếu sai định dạng.
 */
export function ucciToIndex(square: string): number | null {
  if (square.length !== 2) return null;
  const fileCode = square.charCodeAt(0) - 'a'.charCodeAt(0);
  const rankChar = square.charCodeAt(1) - '0'.charCodeAt(0);
  if (fileCode < 0 || fileCode >= BOARD_COLS || rankChar < 0 || rankChar >= BOARD_ROWS) {
    return null;
  }
  const row = 9 - rankChar;
  return toIndex(row, fileCode);
}

export function moveToUcci(from: number, to: number): string {
  return `${indexToUcci(from)}${indexToUcci(to)}`;
}

export function parseUcciMove(
  ucci: string,
): { readonly from: number; readonly to: number } | null {
  const trimmed = ucci.trim().toLowerCase();
  if (trimmed.length !== 4) return null;
  const from = ucciToIndex(trimmed.slice(0, 2));
  const to = ucciToIndex(trimmed.slice(2, 4));
  if (from === null || to === null) return null;
  return { from, to };
}

/** Số cột truyền thống Cờ Tướng: Đỏ đếm 9..1 từ trái sang phải, Đen đếm 1..9 từ trái sang phải */
export function getTraditionalFileNumber(col: number, color: Color): number {
  return color === 'red' ? 9 - col : col + 1;
}
