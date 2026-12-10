import { describe, expect, it } from 'vitest';
import {
  fromIndex,
  getTraditionalFileNumber,
  hasCrossedRiver,
  indexToUcci,
  isInPalace,
  isOnBoard,
  isOwnHalf,
  moveToUcci,
  parseUcciMove,
  toIndex,
  ucciToIndex,
} from './coordinates';

describe('coordinates', () => {
  it('chuyển đổi hai chiều giữa row/col và index 0..89', () => {
    expect(toIndex(0, 0)).toBe(0);
    expect(toIndex(9, 8)).toBe(89);
    expect(fromIndex(0)).toEqual({ row: 0, col: 0 });
    expect(fromIndex(89)).toEqual({ row: 9, col: 8 });
  });

  it('chuyển đổi chính xác tọa độ UCCI (a0..i9)', () => {
    expect(indexToUcci(toIndex(9, 0))).toBe('a0');
    expect(indexToUcci(toIndex(9, 4))).toBe('e0');
    expect(indexToUcci(toIndex(0, 4))).toBe('e9');
    expect(indexToUcci(toIndex(0, 8))).toBe('i9');

    expect(ucciToIndex('a0')).toBe(toIndex(9, 0));
    expect(ucciToIndex('e0')).toBe(toIndex(9, 4));
    expect(ucciToIndex('e9')).toBe(toIndex(0, 4));
    expect(ucciToIndex('i9')).toBe(toIndex(0, 8));

    expect(ucciToIndex('z0')).toBeNull();
    expect(ucciToIndex('a10')).toBeNull();
    expect(ucciToIndex('')).toBeNull();
  });

  it('parse nước đi UCCI chuẩn xác', () => {
    const move = parseUcciMove('h2e2');
    expect(move).toEqual({ from: toIndex(7, 7), to: toIndex(7, 4) });
    expect(moveToUcci(move!.from, move!.to)).toBe('h2e2');
    expect(parseUcciMove('bad')).toBeNull();
    expect(parseUcciMove('j2e2')).toBeNull();
  });

  it('kiểm tra biên bàn cờ, cung và sông', () => {
    expect(isOnBoard(0, 0)).toBe(true);
    expect(isOnBoard(9, 8)).toBe(true);
    expect(isOnBoard(-1, 0)).toBe(false);
    expect(isOnBoard(10, 0)).toBe(false);
    expect(isOnBoard(5, 9)).toBe(false);

    expect(isInPalace(9, 4, 'red')).toBe(true);
    expect(isInPalace(7, 3, 'red')).toBe(true);
    expect(isInPalace(6, 4, 'red')).toBe(false);
    expect(isInPalace(0, 4, 'black')).toBe(true);
    expect(isInPalace(2, 5, 'black')).toBe(true);
    expect(isInPalace(3, 4, 'black')).toBe(false);

    expect(isOwnHalf(5, 'red')).toBe(true);
    expect(hasCrossedRiver(4, 'red')).toBe(true);
    expect(isOwnHalf(4, 'black')).toBe(true);
    expect(hasCrossedRiver(5, 'black')).toBe(true);
  });

  it('tính số cột truyền thống 9..1 cho Đỏ và 1..9 cho Đen', () => {
    expect(getTraditionalFileNumber(0, 'red')).toBe(9);
    expect(getTraditionalFileNumber(8, 'red')).toBe(1);
    expect(getTraditionalFileNumber(0, 'black')).toBe(1);
    expect(getTraditionalFileNumber(8, 'black')).toBe(9);
  });
});
