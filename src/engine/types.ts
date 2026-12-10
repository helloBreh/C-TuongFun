/**
 * Các kiểu dữ liệu lõi cho engine Cờ Tướng Úp (Mystery Xiangqi) và Cờ Tướng cổ điển.
 * File thuần TypeScript — không phụ thuộc React, Next.js, DOM hay network.
 */

export type Color = 'red' | 'black';

/**
 * Ký hiệu chuẩn quốc tế (FEN/UCCI):
 * K = Tướng (King/General)
 * A = Sĩ (Advisor)
 * B = Tượng (Bishop/Elephant)
 * N = Mã (Knight/Horse)
 * R = Xe (Rook/Chariot)
 * C = Pháo (Cannon)
 * P = Tốt / Binh (Pawn/Soldier)
 */
export type PieceType = 'K' | 'A' | 'B' | 'N' | 'R' | 'C' | 'P';

export type GameVariant = 'mystery' | 'standard';

export interface Piece {
  readonly id: string;
  readonly color: Color;
  /** Loại quân thật sự; với quân úp, giá trị này được giữ bí mật cho đến khi lật */
  readonly actualType: PieceType;
  /** Loại quân theo ô xuất phát ban đầu (quyết định cách đi nước đầu khi còn úp) */
  readonly initialSlotType: PieceType;
  /** true nếu quân đã lật ngửa (Tướng luôn true ngay từ đầu ván) */
  readonly isRevealed: boolean;
}

/**
 * Bản biểu diễn công khai của quân cờ (ẩn actualType nếu quân chưa lật),
 * dùng để gửi cho AI hoặc chatbot nhằm đảm bảo tính công bằng của Cờ Tướng Úp.
 */
export interface PublicPiece {
  readonly id: string;
  readonly color: Color;
  readonly visibleType: PieceType | null;
  readonly initialSlotType: PieceType;
  readonly isRevealed: boolean;
}

export interface Move {
  readonly from: number;
  readonly to: number;
  readonly ucci: string;
  readonly piece: Piece;
  readonly captured: Piece | null;
  /** true nếu nước đi này lật một quân đang úp */
  readonly revealed: boolean;
  /** Loại quân thực tế vừa được lật ra (nếu revealed === true) */
  readonly revealedType: PieceType | null;
}

export type GameStatus =
  | 'playing'
  | 'check'
  | 'checkmate'
  | 'stalemate'
  | 'draw_sixty_move'
  | 'draw_repetition';

export interface GameState {
  readonly variant: GameVariant;
  /** Mảng 90 ô (10 hàng x 9 cột), chỉ số = row * 9 + col */
  readonly board: readonly (Piece | null)[];
  readonly turn: Color;
  readonly moveNumber: number;
  /** Số nửa nước đi liên tiếp không có ăn quân hoặc lật quân (luật hòa 60 nước = 120 half-moves) */
  readonly halfMoveClock: number;
  readonly capturedByRed: readonly Piece[];
  readonly capturedByBlack: readonly Piece[];
  readonly lastMove: Move | null;
  readonly positionCounts: Readonly<Record<string, number>>;
}

export type MoveIllegalReason =
  | 'INVALID_FORMAT'
  | 'NO_PIECE'
  | 'WRONG_TURN'
  | 'SAME_SQUARE'
  | 'OWN_PIECE_TARGET'
  | 'OUT_OF_PALACE'
  | 'CANNOT_CROSS_RIVER'
  | 'BLOCKED_HORSE_LEG'
  | 'BLOCKED_ELEPHANT_EYE'
  | 'INVALID_PATTERN'
  | 'CANNON_NEEDS_SCREEN'
  | 'CANNON_BLOCKED'
  | 'PAWN_BACKWARD'
  | 'PAWN_SIDEWAYS_BEFORE_RIVER'
  | 'FLYING_GENERAL'
  | 'LEAVES_KING_IN_CHECK';

export interface MoveValidationResult {
  readonly valid: boolean;
  readonly move?: Move;
  readonly reason?: MoveIllegalReason;
}
