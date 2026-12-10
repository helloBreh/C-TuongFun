import { describe, expect, it } from 'vitest';
import { STANDARD_INITIAL_FEN } from '@/engine';
import { buildLocalAssistantReply } from './local-fallback';

describe('local-fallback assistant', () => {
  it('trả lời đúng luật Cờ Tướng Úp và luật Sĩ/Tượng lật', () => {
    const r1 = buildLocalAssistantReply({
      messages: [{ role: 'user', content: 'Luật Cờ Tướng Úp khác gì Cờ Thường?' }],
    });
    expect(r1.text).toContain('15 quân');

    const r2 = buildLocalAssistantReply({
      messages: [{ role: 'user', content: 'Sĩ và Tượng sau khi lật đi thế nào?' }],
    });
    expect(r2.text).toContain('vượt sông');
    expect(r2.text).toContain('Cửu Cung');
  });

  it('gọi tool engine cục bộ để kiểm tra nước đi UCCI, phân tích thế cờ và gợi ý nước', () => {
    const check = buildLocalAssistantReply({
      messages: [{ role: 'user', content: 'Kiểm tra giúp nước e4d6' }],
      fen: '4k4/9/9/9/4P4/4N4/9/9/9/3K5 w - - 0 1',
    });
    expect(check.toolUsed).toBe('check_move');
    expect(check.text).toContain('cản chân Mã');

    const suggest = buildLocalAssistantReply({
      messages: [{ role: 'user', content: 'Gợi ý nước đi tốt nhất lúc này' }],
      fen: STANDARD_INITIAL_FEN,
    });
    expect(suggest.toolUsed).toBe('suggest_moves');
    expect(suggest.text).toContain('1.');

    const analyze = buildLocalAssistantReply({
      messages: [{ role: 'user', content: 'Phân tích thế cờ hiện tại' }],
      fen: STANDARD_INITIAL_FEN,
    });
    expect(analyze.toolUsed).toBe('get_board_state');
    expect(analyze.text).toContain('Đang tới lượt');
  });

  it('từ chối lịch sự câu hỏi ngoài phạm vi cờ tướng', () => {
    const offTopic = buildLocalAssistantReply({
      messages: [{ role: 'user', content: 'Hôm nay thời tiết thế nào?' }],
    });
    expect(offTopic.text).toContain('chỉ có thể hỗ trợ');
  });
});
