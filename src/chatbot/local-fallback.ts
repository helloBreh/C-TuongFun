import { VI } from '@/i18n/vi';
import type { ChatRequestPayload } from './claude-service';
import { resolveSafeGameState } from './claude-service';
import { executeChatTool } from './tools';

const UCCI_MOVE_REGEX = /\b([a-i][0-9][a-i][0-9])\b/i;
const UCCI_SQUARE_REGEX = /\b([a-i][0-9])\b/i;

export interface LocalAssistantResponse {
  readonly text: string;
  readonly toolUsed?: string;
}

/**
 * Trợ lý Cục bộ thông minh chạy hoàn toàn trên engine & AI nội bộ khi chưa cấu hình ANTHROPIC_API_KEY.
 * Giúp toàn bộ khung chat và 4 nút câu hỏi nhanh đều trả lời sống động, chính xác theo thế cờ thực tế.
 */
export function buildLocalAssistantReply(
  payload: ChatRequestPayload,
): LocalAssistantResponse {
  const lastUserMsg =
    [...payload.messages].reverse().find((m) => m.role === 'user')?.content ?? '';
  const q = lastUserMsg.toLowerCase();
  const state = resolveSafeGameState(payload.fen);
  const ranked = payload.ranked ?? false;
  const footer = `\n\n— *Chế độ trợ lý cục bộ (thêm ANTHROPIC_API_KEY vào .env.local để kích hoạt Claude AI đầy đủ).*`;

  // 1. Kiểm tra nước đi UCCI cụ thể (ví dụ "e4d6", "h2e2")
  const moveMatch = lastUserMsg.match(UCCI_MOVE_REGEX);
  if (moveMatch?.[1] && state) {
    const moveStr = moveMatch[1].toLowerCase();
    const res = executeChatTool('check_move', { move: moveStr }, { state, ranked });
    if (res.ok && res.valid === true) {
      const extras: string[] = [];
      if (res.willRevealHiddenPiece) extras.push('sẽ lật mở 1 quân úp');
      if (res.willCapture) extras.push('sẽ ăn quân đối phương');
      const note = extras.length > 0 ? ` (${extras.join(', ')})` : '';
      return {
        toolUsed: 'check_move',
        text: `Nước đi **${moveStr}** hoàn toàn **hợp lệ**${note}! Bạn có thể bấm trực tiếp trên bàn cờ để thực hiện.${footer}`,
      };
    }
    if (res.ok && res.valid === false) {
      return {
        toolUsed: 'check_move',
        text: `Nước đi **${moveStr}** **không hợp lệ**: ${String(res.reason ?? 'Vi phạm luật di chuyển.')}${footer}`,
      };
    }
  }

  // 2. Gợi ý nước đi tốt nhất
  if (
    q.includes('gợi ý') ||
    q.includes('goi y') ||
    q.includes('nước tốt') ||
    q.includes('nước tiếp') ||
    q.includes('đi đâu') ||
    q.includes('nên đi')
  ) {
    if (!state) {
      return {
        text: `Chưa nhận được thế cờ hợp lệ từ bàn cờ. Bạn hãy thử bắt đầu ván mới rồi hỏi lại nhé!${footer}`,
      };
    }
    const res = executeChatTool('suggest_moves', { count: 3 }, { state, ranked });
    if (!res.ok) {
      return {
        toolUsed: 'suggest_moves',
        text: `${String(res.error ?? 'Không thể gợi ý nước đi lúc này.')}${footer}`,
      };
    }
    const suggestions = (res.suggestions ?? []) as Array<{
      readonly move: string;
      readonly scoreCentipawns: number;
      readonly revealsHiddenPiece: boolean;
      readonly capturesPiece: boolean;
    }>;
    if (suggestions.length === 0) {
      return {
        toolUsed: 'suggest_moves',
        text: `Hiện không còn nước đi hợp lệ nào — ván cờ đã kết thúc!${footer}`,
      };
    }
    const lines = suggestions.map((s, idx) => {
      const tags: string[] = [];
      if (s.capturesPiece) tags.push('ăn quân');
      if (s.revealsHiddenPiece) tags.push('lật quân úp');
      const tagStr = tags.length > 0 ? ` — ${tags.join(', ')}` : '';
      const scoreFormatted = `${s.scoreCentipawns >= 0 ? '+' : ''}${(s.scoreCentipawns / 100).toFixed(1)}`;
      return `${idx + 1}. **${s.move.toUpperCase()}** (đánh giá ${scoreFormatted}${tagStr})`;
    });
    return {
      toolUsed: 'suggest_moves',
      text: `Gợi ý top nước đi cho bên **${String(res.turn)}**:\n${lines.join('\n')}\n\nMẹo: Bấm nút **Gợi ý** trên thanh công cụ dưới bàn cờ để hiện mũi tên màu cam trực quan!${footer}`,
    };
  }

  // 3. Phân tích thế cờ hiện tại / hỏi lượt / chiếu / số quân úp / nước hợp lệ của 1 ô
  if (
    q.includes('phân tích') ||
    q.includes('phan tich') ||
    q.includes('thế cờ') ||
    q.includes('hiện tại') ||
    q.includes('đang chiếu') ||
    q.includes('lượt') ||
    q.includes('nước hợp lệ')
  ) {
    if (state) {
      const sqMatch = lastUserMsg.match(UCCI_SQUARE_REGEX);
      if (sqMatch?.[1] && (q.includes('hợp lệ') || q.includes('đi được'))) {
        const sq = sqMatch[1].toLowerCase();
        const legal = executeChatTool('list_legal_moves', { square: sq }, { state, ranked });
        if (legal.ok) {
          const list = (legal.moves ?? []) as string[];
          return {
            toolUsed: 'list_legal_moves',
            text:
              list.length > 0
                ? `Ô **${sq}** hiện có **${list.length}** nước hợp lệ: ${list.join(', ')}.${footer}`
                : `Ô **${sq}** hiện không có nước đi hợp lệ nào (hoặc chưa tới lượt quân đó).${footer}`,
          };
        }
      }

      const boardInfo = executeChatTool('get_board_state', {}, { state, ranked });
      if (boardInfo.ok) {
        const hidden = boardInfo.hiddenCounts as { red: number; black: number };
        const pieces = boardInfo.pieces as Array<{ color: string }>;
        const redTotal = pieces.filter((p) => p.color === VI.colors.red).length;
        const blackTotal = pieces.filter((p) => p.color === VI.colors.black).length;
        return {
          toolUsed: 'get_board_state',
          text:
            `Tình hình thế cờ **${String(boardInfo.variant)}** (nước thứ ${String(boardInfo.moveNumber)}):\n` +
            `- **Đang tới lượt:** Bên ${String(boardInfo.turn)} (${String(boardInfo.status)})\n` +
            `- **Quân còn lại:** Đỏ ${redTotal} quân (${hidden.red} quân úp) • Đen ${blackTotal} quân (${hidden.black} quân úp)\n` +
            `- **Chiếu Tướng:** ${boardInfo.inCheck ? 'Đang bị chiếu! Cần giải chiếu ngay.' : 'Hai Tướng hiện đang an toàn.'}${footer}`,
        };
      }
    }
  }

  // 4. Hỏi luật Sĩ & Tượng trong Cờ Tướng Úp
  if ((q.includes('sĩ') || q.includes('tượng')) && (q.includes('lật') || q.includes('úp') || q.includes('sông') || q.includes('cung'))) {
    return {
      text:
        `Trong **Cờ Tướng Úp**, ngay sau khi lật ngửa:\n` +
        `- **Sĩ (仕/士):** Được giải phóng khỏi Cửu Cung, đi chéo 1 ô trên **toàn bàn cờ** và có thể trực tiếp chiếu Tướng địch.\n` +
        `- **Tượng (相/象):** Được phép **vượt sông** đi chéo 2 ô khắp bàn cờ (nhưng vẫn bị cản mắt Tượng nếu ô chéo giữa có quân chắn).\n` +
        `- Lưu ý: Khi còn đang úp ở vị trí xuất phát, quân ở ô Sĩ vẫn phải bước vào tâm cung và quân ở ô Tượng vẫn đi trong sân nhà ở nước đầu tiên.${footer}`,
    };
  }

  // 5. Hỏi luật Cờ Tướng Úp khác Cờ Thường
  if (q.includes('khác gì') || q.includes('luật') || q.includes('cờ úp') || q.includes('quân úp')) {
    return {
      text:
        `**Cờ Tướng Úp** khác Cờ Tướng cổ điển ở 4 điểm cốt lõi:\n` +
        `1. **Xếp quân bí mật:** Chỉ 2 Tướng ngửa ban đầu; 15 quân còn lại mỗi bên xáo trộn và đặt úp.\n` +
        `2. **Lật quân ở nước đầu:** Quân đang úp đi theo luật của ô đứng ban đầu, chạm ô đích sẽ lật ngửa thành quân thật.\n` +
        `3. **Sĩ & Tượng tự do:** Sau khi lật, Sĩ được ra khỏi cung và Tượng được qua sông.\n` +
        `4. **Đọc xác suất quân úp:** Bạn có thể xem thẻ **Xác suất quân úp còn lại** ở bảng Trận đấu để tính toán chiến thuật.${footer}`,
    };
  }

  // 6. Hỏi luật Pháo / Mã / Lộ mặt Tướng / Chiếu bí
  if (q.includes('pháo') || q.includes('mã') || q.includes('lộ mặt') || q.includes('hòa') || q.includes('khốn bí')) {
    return {
      text:
        `Tóm tắt luật Cờ Tướng cốt lõi:\n` +
        `- **Pháo:** Đi thẳng/ngang như Xe, nhưng muốn **ăn quân phải nhảy qua đúng 1 quân làm ngòi**.\n` +
        `- **Mã:** Đi chữ nhật 2×1, bị **cản chân Mã** nếu có quân chắn ngay sát cạnh theo hướng bước thẳng.\n` +
        `- **Lộ mặt Tướng:** Cấm để hai Tướng nhìn thẳng nhau trên cùng cột mà không có quân chắn ở giữa.\n` +
        `- **Thắng/Hòa:** Chiếu bí hoặc **Khốn bí** (hết nước đi hợp lệ) đều thua; hòa khi lặp thế cờ 3 lần hoặc 60 nước không ăn/lật quân.${footer}`,
    };
  }

  // 7. Hướng dẫn dùng giao diện web
  if (q.includes('giao diện') || q.includes('bàn cờ') || q.includes('gỗ sơn mài') || q.includes('hồi văn') || q.includes('xoay') || q.includes('âm thanh')) {
    return {
      text:
        `Hướng dẫn nhanh các nút trên web:\n` +
        `- **Giao diện:** Chọn giữa 3 bàn cờ (*Gỗ sơn mài*, *Giấy dó cổ điển*, *Gỗ truyền thống*) và 4 bộ quân (*Cổ điển Trung Quốc* viền Hồi văn, *Sơn mài 3D*, *Ngọc bích gỗ viền*, *Giấy dó mực son*).\n` +
        `- **Thanh công cụ dưới bàn cờ:** Bấm **Gợi ý** để hiện mũi tên cam, **Đi lại**, **Xoay bàn**, hoặc **Âm thanh** để bật/tắt tiếng cờ gỗ.\n` +
        `- **Biên bản nước đi:** Bấm trực tiếp vào bất kỳ nước nào để xem lại (replay) bàn cờ tại thời điểm đó.${footer}`,
    };
  }

  // 8. Câu hỏi ngoài phạm vi
  return {
    text: `${VI.chat.refusalMessage}${footer}`,
  };
}
