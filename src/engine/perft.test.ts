import { describe, expect, it } from 'vitest';
import { createMysteryGameState, createSeededRng, createStandardGameState } from './game';
import { perft } from './perft';

describe('perft — kiểm chứng chuẩn Cờ Tướng (CLAUDE.md)', () => {
  it('ra chính xác số perft cho độ sâu 1, 2, 3 từ thế ban đầu chuẩn (44 / 1 920 / 79 666)', () => {
    const state = createStandardGameState();
    expect(perft(state, 0)).toBe(1);
    expect(perft(state, 1)).toBe(44);
    expect(perft(state, 2)).toBe(1920);
    expect(perft(state, 3)).toBe(79666);
  });

  it('ra chính xác số perft cho độ sâu 4 từ thế ban đầu chuẩn (3 290 240)', () => {
    const state = createStandardGameState();
    expect(perft(state, 4)).toBe(3290240);
  }, 60_000);

  it('thế cờ Cờ Tướng Úp ban đầu có đúng 44 nước mở màn ở độ sâu 1 và từ chối độ sâu âm', () => {
    const mystery = createMysteryGameState(createSeededRng(2026));
    expect(perft(mystery, 1)).toBe(44);
    expect(() => perft(mystery, -1)).toThrow();
  });
});
