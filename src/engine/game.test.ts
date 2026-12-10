import { describe, expect, it } from 'vitest';
import { toIndex } from './coordinates';
import { parseFen } from './fen';
import {
  applyUcciMove,
  createMysteryGameState,
  createSeededRng,
  createStandardGameState,
  getGameStatus,
  getRemainingHiddenPool,
  getWinner,
  toPublicBoard,
} from './game';
import { getLegalMoves } from './moves';

describe('game — vòng đời ván Cờ Tướng Úp', () => {
  it('khởi tạo bàn Cờ Tướng Úp với đúng 2 Tướng ngửa và 30 quân úp đủ chủng loại', () => {
    const state = createMysteryGameState(createSeededRng(12345));
    expect(state.variant).toBe('mystery');
    expect(state.turn).toBe('red');

    const redPieces = state.board.filter((p) => p?.color === 'red');
    const blackPieces = state.board.filter((p) => p?.color === 'black');
    expect(redPieces).toHaveLength(16);
    expect(blackPieces).toHaveLength(16);

    const revealed = state.board.filter((p) => p?.isRevealed);
    expect(revealed).toHaveLength(2);
    expect(revealed.every((p) => p?.actualType === 'K')).toBe(true);

    // Nước đầu tiên ở Cờ Tướng Úp có đúng 44 nước hợp lệ như Cờ Tướng chuẩn
    expect(getLegalMoves(state)).toHaveLength(44);
  });

  it('RNG có seed tạo ra đúng cùng một bàn cờ úp có thể tái lập', () => {
    const a = createMysteryGameState(createSeededRng(999));
    const b = createMysteryGameState(createSeededRng(999));
    expect(a.board.map((p) => p?.actualType ?? null)).toEqual(
      b.board.map((p) => p?.actualType ?? null),
    );
  });

  it('toPublicBoard che toàn bộ actualType của quân chưa lật', () => {
    const state = createMysteryGameState(createSeededRng(7));
    const pub = toPublicBoard(state);
    const hidden = pub.filter((p) => p && !p.isRevealed);
    expect(hidden).toHaveLength(30);
    expect(hidden.every((p) => p?.visibleType === null)).toBe(true);

    const kings = pub.filter((p) => p && p.isRevealed);
    expect(kings).toHaveLength(2);
    expect(kings.every((p) => p?.visibleType === 'K')).toBe(true);
  });

  it('getRemainingHiddenPool trừ đúng quân đã lật và bảo mật quân úp bị ăn theo góc nhìn người chơi', () => {
    // Tạo thế cờ có 1 quân Đen đang úp tại a4 bản chất là Xe, Xe Đỏ ở a0 ăn trực tiếp nó (Tướng Đỏ tại d0 tránh lộ mặt)
    const parsed = parseFen('4k4/9/9/9/9/[r:r]8/9/9/9/R2K5 w - - 0 1 m');
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;

    const afterCapture = applyUcciMove(parsed.state, 'a0a4');
    expect(afterCapture).not.toBeNull();
    expect(afterCapture!.state.capturedByRed).toHaveLength(1);
    expect(afterCapture!.state.capturedByRed[0]?.isRevealed).toBe(false);

    // Góc nhìn Đỏ (người ăn quân úp Đen): biết đã ăn 1 Xe Đen -> chỉ còn 1 Xe Đen ẩn
    const poolSeenByRed = getRemainingHiddenPool(afterCapture!.state, 'black', 'red');
    expect(poolSeenByRed.R).toBe(1);

    // Góc nhìn Đen (bên bị ăn quân úp): không biết quân úp mình mất là gì -> pool vẫn giữ 2 Xe
    const poolSeenByBlack = getRemainingHiddenPool(afterCapture!.state, 'black', 'black');
    expect(poolSeenByBlack.R).toBe(2);
  });

  it('phát hiện hòa do lặp lại thế cờ 3 lần (draw_repetition) và hòa 60 nước (draw_sixty_move)', () => {
    const base = parseFen('4k4/9/9/9/9/9/9/9/9/3K5 w - - 0 1');
    if (!base.ok) throw new Error(base.error);

    let s = base.state;
    // Lặp chu trình 4 nước 2 lần để đạt 3 lần xuất hiện thế cờ ban đầu (không phạm lộ mặt Tướng)
    const cycle = ['d0d1', 'e9e8', 'd1d0', 'e8e9'];
    for (let repeat = 0; repeat < 2; repeat += 1) {
      for (const ucci of cycle) {
        const res = applyUcciMove(s, ucci);
        expect(res).not.toBeNull();
        s = res!.state;
      }
    }
    expect(getGameStatus(s)).toBe('draw_repetition');
    expect(getWinner(s)).toBeNull();

    const sixty = parseFen('4k4/9/9/9/9/9/9/9/9/3K5 w - - 120 61');
    if (!sixty.ok) throw new Error(sixty.error);
    expect(getGameStatus(sixty.state)).toBe('draw_sixty_move');
  });

  it('createStandardGameState đặt đúng 32 quân ngửa', () => {
    const std = createStandardGameState();
    expect(std.variant).toBe('standard');
    expect(std.board[toIndex(9, 4)]?.actualType).toBe('K');
    expect(std.board.filter((p) => p?.isRevealed)).toHaveLength(32);
  });
});
