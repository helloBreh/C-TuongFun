import { describe, expect, it } from 'vitest';
import { STANDARD_INITIAL_FEN } from './constants';
import { toIndex } from './coordinates';
import { parseFen, toFen } from './fen';
import { createMysteryGameState, createSeededRng } from './game';

describe('fen', () => {
  it('parse và serialize lại nguyên vẹn FEN chuẩn Cờ Tướng', () => {
    const parsed = parseFen(STANDARD_INITIAL_FEN);
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;

    expect(parsed.state.variant).toBe('standard');
    expect(parsed.state.turn).toBe('red');
    expect(toFen(parsed.state)).toBe(STANDARD_INITIAL_FEN);
  });

  it('parse và serialize Extended Mystery FEN kèm chế độ ẩn quân úp', () => {
    const initial = createMysteryGameState(createSeededRng(42));
    const fullFen = toFen(initial);
    expect(fullFen.endsWith(' m')).toBe(true);

    const reparsed = parseFen(fullFen);
    expect(reparsed.ok).toBe(true);
    if (!reparsed.ok) return;

    expect(reparsed.state.variant).toBe('mystery');
    expect(toFen(reparsed.state)).toBe(fullFen);

    const redactedFen = toFen(initial, { redactHidden: true });
    expect(redactedFen).toContain(':?]');
    const parsedRedacted = parseFen(redactedFen);
    expect(parsedRedacted.ok).toBe(true);
  });

  it('hỗ trợ ký hiệu thay thế E (Elephant) và H (Horse) và lượt r/w/b', () => {
    const fen = '4k4/9/9/9/9/9/9/9/9/2EH1K3 r - - 0 1';
    const parsed = parseFen(fen);
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;

    expect(parsed.state.turn).toBe('red');
    expect(parsed.state.board[toIndex(9, 2)]?.actualType).toBe('B');
    expect(parsed.state.board[toIndex(9, 3)]?.actualType).toBe('N');
  });

  it('từ chối các chuỗi FEN sai định dạng hoặc thiếu Tướng', () => {
    expect(parseFen('').ok).toBe(false);
    expect(parseFen('4k4/9/9/9/9/9/9/9/9/4K4').ok).toBe(false); // thiếu lượt đi
    expect(parseFen('4k4/9/9/9/9/9/9/9/4K4 w - - 0 1').ok).toBe(false); // chỉ 9 hàng
    expect(parseFen('4k4/9/9/9/9/9/9/9/9/4K4 x - - 0 1').ok).toBe(false); // lượt sai
    expect(parseFen('9/9/9/9/9/9/9/9/9/4K4 w - - 0 1').ok).toBe(false); // thiếu Tướng Đen
    expect(parseFen('4k4/9/9/9/9/9/9/9/9/4K3 w - - 0 1').ok).toBe(false); // hàng 8 cột
    expect(parseFen('4k4/9/9/9/9/9/9/9/9/[R:p4K3 w - - 0 1').ok).toBe(false); // thiếu ]
    expect(parseFen('4k4/9/9/9/9/9/9/9/9/[K:r]3K4 w - - 0 1 m').ok).toBe(false); // Tướng không thể úp
    expect(parseFen('4k4/9/9/9/9/9/9/9/9/[R:x]3K4 w - - 0 1 m').ok).toBe(false); // quân ẩn sai ký tự
    expect(parseFen('4k4/9/9/9/9/9/9/9/9/[RP]3K4 w - - 0 1 m').ok).toBe(false); // thiếu dấu :
    expect(parseFen('4k4/9/9/9/9/9/9/9/9/4K4 w - - -1 1').ok).toBe(false); // halfMove âm
    expect(parseFen('4k4/9/9/9/9/9/9/9/9/4K4 w - - 0 0').ok).toBe(false); // moveNumber < 1
    expect(parseFen('4k4/9/9/9/9/9/9/9/9/4K4 w - - 0 1 z').ok).toBe(false); // biến thể sai
    expect(parseFen('4k4/9/9/9/9/9/9/9/9/4K3Z w - - 0 1').ok).toBe(false); // ký tự quân sai
  });
});
