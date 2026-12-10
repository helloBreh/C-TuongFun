import { describe, expect, it } from 'vitest';
import { createMysteryGameState, createSeededRng, parseFen } from '@/engine';
import { executeChatTool } from './tools';

function mustParse(fen: string) {
  const res = parseFen(fen);
  if (!res.ok) throw new Error(res.error);
  return res.state;
}

describe('chatbot tools', () => {
  it('get_board_state ẩn danh tính thật của các quân úp', () => {
    const state = createMysteryGameState(createSeededRng(10));
    const res = executeChatTool('get_board_state', {}, { state, ranked: false });

    expect(res.ok).toBe(true);
    expect(String(res.fen)).toContain(':?]');
    expect(res.hiddenCounts).toEqual({ red: 15, black: 15 });
  });

  it('check_move phát hiện cản chân Mã và trả về giải thích tiếng Việt', () => {
    const state = mustParse('4k4/9/9/9/4P4/4N4/9/9/9/3K5 w - - 0 1');
    const bad = executeChatTool('check_move', { move: 'e4d6' }, { state, ranked: false });
    expect(bad.ok).toBe(true);
    expect(bad.valid).toBe(false);
    expect(bad.reasonCode).toBe('BLOCKED_HORSE_LEG');
    expect(String(bad.reason)).toContain('cản chân Mã');

    const ok = executeChatTool('check_move', { move: 'e4c5' }, { state, ranked: false });
    expect(ok.ok).toBe(true);
    expect(ok.valid).toBe(true);
  });

  it('list_legal_moves trả về danh sách nước đi hợp lệ của một ô và toàn bàn', () => {
    const state = mustParse('4k4/9/9/9/9/9/9/9/9/4K4 w - - 0 1');
    const kingMoves = executeChatTool(
      'list_legal_moves',
      { square: 'e0' },
      { state, ranked: false },
    );
    expect(kingMoves.ok).toBe(true);
    // e0 -> e1 vẫn lộ mặt Tướng với e9; chỉ đi được d0 hoặc f0!
    expect(kingMoves.moves).toEqual(['e0d0', 'e0f0']);
  });

  it('suggest_moves hoạt động ở ván thường và bị tắt ở ván xếp hạng', () => {
    const state = mustParse('3k5/R8/9/9/p8/9/9/9/9/4K2R1 w - - 0 1');

    const rankedBlocked = executeChatTool(
      'suggest_moves',
      { count: 2 },
      { state, ranked: true },
    );
    expect(rankedBlocked.ok).toBe(false);
    expect(String(rankedBlocked.error)).toContain('xếp hạng');

    const allowed = executeChatTool('suggest_moves', { count: 2 }, { state, ranked: false });
    expect(allowed.ok).toBe(true);
    const suggestions = allowed.suggestions as Array<{ move: string }>;
    expect(suggestions[0]?.move).toBe('h0h9');
  });

  it('trả về lỗi an toàn khi không có state hoặc input sai zod schema', () => {
    expect(executeChatTool('get_board_state', {}, { state: null, ranked: false }).ok).toBe(
      false,
    );
    const state = mustParse('4k4/9/9/9/9/9/9/9/9/3K5 w - - 0 1');
    expect(
      executeChatTool('check_move', { move: 'bad', extra: 1 }, { state, ranked: false }).ok,
    ).toBe(false);
    expect(executeChatTool('unknown_tool', {}, { state, ranked: false }).ok).toBe(false);
  });
});
