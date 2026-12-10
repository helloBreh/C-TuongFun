import type Anthropic from '@anthropic-ai/sdk';
import { z } from 'zod';
import { suggestTopMoves } from '@/ai';
import {
  BOARD_SIZE,
  PIECE_NAME_VI,
  getGameStatus,
  getLegalMoves,
  indexToUcci,
  isKingInCheck,
  toFen,
  toPublicBoard,
  ucciToIndex,
  validateUcciMove,
  type GameState,
} from '@/engine';
import { VI } from '@/i18n/vi';

export const GetBoardStateInputSchema = z.object({}).strict();

export const CheckMoveInputSchema = z
  .object({
    move: z.string().min(4).max(4),
  })
  .strict();

export const ListLegalMovesInputSchema = z
  .object({
    square: z.string().min(2).max(2).optional(),
  })
  .strict();

export const SuggestMovesInputSchema = z
  .object({
    count: z.number().int().min(1).max(3).optional(),
  })
  .strict();

export type ChatToolName =
  | 'get_board_state'
  | 'check_move'
  | 'list_legal_moves'
  | 'suggest_moves';

export interface ToolExecutionContext {
  readonly state: GameState | null;
  readonly ranked: boolean;
}

/**
 * Định nghĩa tools chuẩn cho Claude API (kèm cache_control trên tool cuối để bật prompt caching).
 */
export const CHATBOT_TOOLS: Anthropic.Messages.Tool[] = [
  {
    name: 'get_board_state',
    description:
      'Lấy trạng thái thế cờ hiện tại đã được server kiểm duyệt (ẩn danh tính thật của quân úp): FEN, biến thể, bên đang đi, số quân úp, danh sách quân theo tọa độ UCCI và trạng thái chiếu.',
    input_schema: {
      type: 'object',
      properties: {},
      additionalProperties: false,
    },
  },
  {
    name: 'check_move',
    description:
      'Kiểm tra xem một nước đi dạng UCCI (ví dụ "h2e2") có hợp lệ trên thế cờ hiện tại hay không, kèm lý do chi tiết bằng tiếng Việt nếu phạm luật.',
    input_schema: {
      type: 'object',
      properties: {
        move: {
          type: 'string',
          description: 'Nước đi UCCI 4 ký tự, ví dụ "h2e2".',
        },
      },
      required: ['move'],
      additionalProperties: false,
    },
  },
  {
    name: 'list_legal_moves',
    description:
      'Liệt kê các nước đi hợp lệ hiện tại (của một ô UCCI cụ thể hoặc toàn bộ bên đang tới lượt).',
    input_schema: {
      type: 'object',
      properties: {
        square: {
          type: 'string',
          description: 'Tùy chọn tọa độ ô UCCI 2 ký tự (ví dụ "b0"). Bỏ trống để lấy tất cả.',
        },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'suggest_moves',
    description:
      'Gợi ý 1 đến 3 nước đi tốt nhất kèm điểm đánh giá từ AI cục bộ (giới hạn 1 giây). Tự động bị vô hiệu hóa trong ván xếp hạng.',
    input_schema: {
      type: 'object',
      properties: {
        count: {
          type: 'integer',
          minimum: 1,
          maximum: 3,
          description: 'Số lượng nước gợi ý (1 đến 3, mặc định 3).',
        },
      },
      additionalProperties: false,
    },
    cache_control: { type: 'ephemeral' },
  },
];

export function executeChatTool(
  name: string,
  rawInput: unknown,
  ctx: ToolExecutionContext,
): Record<string, unknown> {
  if (!ctx.state) {
    return {
      ok: false,
      error: 'Không có thế cờ hợp lệ nào được gửi kèm từ bàn cờ hiện tại.',
    };
  }

  switch (name) {
    case 'get_board_state': {
      const parsed = GetBoardStateInputSchema.safeParse(rawInput ?? {});
      if (!parsed.success) {
        return { ok: false, error: 'Tham số không hợp lệ cho get_board_state.' };
      }

      const publicBoard = toPublicBoard(ctx.state);
      const pieces: Array<{
        readonly square: string;
        readonly color: string;
        readonly revealed: boolean;
        readonly label: string;
      }> = [];

      let hiddenRed = 0;
      let hiddenBlack = 0;

      for (let i = 0; i < BOARD_SIZE; i += 1) {
        const p = publicBoard[i];
        if (!p) continue;
        if (!p.isRevealed) {
          if (p.color === 'red') hiddenRed += 1;
          else hiddenBlack += 1;
        }
        const label = p.isRevealed && p.visibleType
          ? PIECE_NAME_VI[p.visibleType]
          : `Quân úp (ô ${PIECE_NAME_VI[p.initialSlotType]})`;
        pieces.push({
          square: indexToUcci(i),
          color: VI.colors[p.color],
          revealed: p.isRevealed,
          label,
        });
      }

      const status = getGameStatus(ctx.state);
      return {
        ok: true,
        variant: VI.variants[ctx.state.variant],
        fen: toFen(ctx.state, { redactHidden: true }),
        turn: VI.colors[ctx.state.turn],
        moveNumber: ctx.state.moveNumber,
        inCheck: isKingInCheck(ctx.state.board, ctx.state.turn, ctx.state.variant),
        status: VI.status[status],
        hiddenCounts: { red: hiddenRed, black: hiddenBlack },
        pieces,
      };
    }

    case 'check_move': {
      const parsed = CheckMoveInputSchema.safeParse(rawInput);
      if (!parsed.success) {
        return {
          ok: false,
          error: 'Định dạng tham số move không hợp lệ. Cần chuỗi UCCI 4 ký tự (vd: h2e2).',
        };
      }
      const result = validateUcciMove(ctx.state, parsed.data.move);
      if (result.valid && result.move) {
        return {
          ok: true,
          valid: true,
          move: result.move.ucci,
          willRevealHiddenPiece: result.move.revealed,
          willCapture: result.move.captured !== null,
        };
      }
      const reasonCode = result.reason ?? 'INVALID_PATTERN';
      return {
        ok: true,
        valid: false,
        move: parsed.data.move,
        reasonCode,
        reason: VI.illegalReasons[reasonCode],
      };
    }

    case 'list_legal_moves': {
      const parsed = ListLegalMovesInputSchema.safeParse(rawInput ?? {});
      if (!parsed.success) {
        return { ok: false, error: 'Tham số square không hợp lệ.' };
      }

      if (parsed.data.square) {
        const sqIdx = ucciToIndex(parsed.data.square.toLowerCase());
        if (sqIdx === null) {
          return {
            ok: false,
            error: `Ô "${parsed.data.square}" không nằm trên bàn cờ (hợp lệ: a0..i9).`,
          };
        }
        const moves = getLegalMoves(ctx.state, sqIdx);
        return {
          ok: true,
          square: parsed.data.square.toLowerCase(),
          count: moves.length,
          moves: moves.map((m) => m.ucci),
        };
      }

      const allMoves = getLegalMoves(ctx.state);
      return {
        ok: true,
        turn: VI.colors[ctx.state.turn],
        count: allMoves.length,
        moves: allMoves.map((m) => m.ucci),
      };
    }

    case 'suggest_moves': {
      const parsed = SuggestMovesInputSchema.safeParse(rawInput ?? {});
      if (!parsed.success) {
        return { ok: false, error: 'Tham số count phải là số nguyên từ 1 đến 3.' };
      }
      if (ctx.ranked) {
        return {
          ok: false,
          error: 'Không hỗ trợ gợi ý nước đi trong ván xếp hạng với người thật.',
        };
      }
      const count = parsed.data.count ?? 3;
      const suggestions = suggestTopMoves(ctx.state, count, {
        maxDepth: 3,
        timeLimitMs: 900,
      });

      return {
        ok: true,
        turn: VI.colors[ctx.state.turn],
        suggestions: suggestions.map((s) => ({
          move: s.ucci,
          scoreCentipawns: s.score,
          depth: s.depth,
          revealsHiddenPiece: s.move.revealed,
          capturesPiece: s.move.captured !== null,
        })),
      };
    }

    default:
      return { ok: false, error: `Công cụ không được hỗ trợ: "${name}"` };
  }
}
