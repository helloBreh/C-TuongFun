import { describe, expect, it } from 'vitest';
import { createMysteryGameState, createSeededRng, parseFen } from '@/engine';
import { computeExpectedHiddenValue, evaluateState } from './evaluate';
import { getBestMove, sanitizeStateForSearch, suggestTopMoves } from './search';

function mustParse(fen: string) {
  const res = parseFen(fen);
  if (!res.ok) throw new Error(res.error);
  return res.state;
}

describe('ai — bot đánh Cờ Tướng Úp công bằng', () => {
  it('tìm thấy nước chiếu bí ngay trong 1 nước', () => {
    // Tướng Đen tại d9, Tốt Đen tại a5 (nên nước không chiếu sẽ không gây khốn bí); Xe Đỏ a8 khóa hàng 8, Xe Đỏ h0 lên h9 chiếu bí duy nhất
    const state = mustParse('3k5/R8/9/9/p8/9/9/9/9/4K2R1 w - - 0 1');
    const best = getBestMove(state, { maxDepth: 2, timeLimitMs: 500 });
    expect(best).not.toBeNull();
    expect(best!.ucci).toBe('h0h9');
    expect(best!.score).toBeGreaterThan(100_000);
  });

  it('ưu tiên ăn quân Xe không được bảo vệ', () => {
    const state = mustParse('4k4/9/9/9/4r4/9/9/9/9/3K1R3 w - - 0 1');
    // Xe Đỏ f0 không ăn thẳng được e5; đặt Xe Đỏ tại e0 ăn Xe Đen tại e5
    const captureState = mustParse('4k4/9/9/9/4r4/9/9/9/9/3KR4 w - - 0 1');
    const best = getBestMove(captureState, { maxDepth: 2, timeLimitMs: 500 });
    expect(best).not.toBeNull();
    expect(best!.ucci).toBe('e0e5');
    expect(evaluateState(state, 'red')).toBeLessThan(0);
  });

  it('KHÔNG gian lận đọc trộm quân úp: hai thế cờ khác mặt ẩn nhưng cùng mặt công khai phải ra đúng cùng kết quả tìm kiếm', () => {
    // Hai thế cờ Cờ Úp giống hệt vị trí công khai, nhưng mặt ẩn sau quân úp hoàn toàn khác nhau
    const fenA = '4k4/9/9/9/9/9/4[P:R]4/9/9/[R:P]3K4 w - - 0 1 m';
    const fenB = '4k4/9/9/9/9/9/4[P:P]4/9/9/[R:R]3K4 w - - 0 1 m';

    const stateA = mustParse(fenA);
    const stateB = mustParse(fenB);

    expect(evaluateState(stateA, 'red')).toBe(evaluateState(stateB, 'red'));
    expect(sanitizeStateForSearch(stateA).board).toEqual(
      sanitizeStateForSearch(stateB).board,
    );

    const bestA = getBestMove(stateA, { maxDepth: 2, timeLimitMs: 500 });
    const bestB = getBestMove(stateB, { maxDepth: 2, timeLimitMs: 500 });
    expect(bestA?.ucci).toBe(bestB?.ucci);
    expect(bestA?.score).toBe(bestB?.score);
  });

  it('trả về danh sách gợi ý tối đa count nước và tuân thủ giới hạn thời gian trên bàn Cờ Úp', () => {
    const mystery = createMysteryGameState(createSeededRng(100));
    const expectedVal = computeExpectedHiddenValue(mystery, 'red', 'red');
    expect(expectedVal).toBeGreaterThan(200);
    expect(expectedVal).toBeLessThan(450);

    const start = Date.now();
    const suggestions = suggestTopMoves(mystery, 3, {
      maxDepth: 2,
      timeLimitMs: 600,
    });
    const elapsed = Date.now() - start;

    expect(suggestions.length).toBe(3);
    expect(elapsed).toBeLessThan(1500);
  });
});
