import {
  BOARD_SIZE,
  fromIndex,
  getRemainingHiddenPool,
  hasCrossedRiver,
  isInPalace,
  type Color,
  type GameState,
  type GameVariant,
  type Piece,
  type PieceType,
} from '@/engine';

/** Giá trị vật chất cơ bản (tính bằng centipawn) */
export function getPieceBaseValue(type: PieceType, variant: GameVariant): number {
  switch (type) {
    case 'K':
      return 10000;
    case 'R':
      return 900;
    case 'C':
      return 480;
    case 'N':
      return 430;
    case 'B':
      return variant === 'mystery' ? 260 : 200;
    case 'A':
      return variant === 'mystery' ? 240 : 200;
    case 'P':
      return 110;
  }
}

/** Điểm cộng vị trí cho quân đã lật dựa trên tọa độ (chuẩn hóa theo góc nhìn bên Đỏ: row 0 = đáy địch, row 9 = đáy nhà) */
function getPositionalBonus(
  type: PieceType,
  row: number,
  col: number,
  color: Color,
  variant: GameVariant,
): number {
  const r = color === 'red' ? row : 9 - row;
  const centerDist = Math.abs(col - 4);

  switch (type) {
    case 'K':
      // Tướng ưu tiên đứng tâm cung hàng đáy
      return (9 - r) * -6 + (centerDist === 0 ? 15 : 0);

    case 'R': {
      // Xe kiểm soát trung lộ và hàng áp sát sông / đáy địch
      let bonus = (4 - centerDist) * 6;
      if (r <= 4) bonus += 24;
      if (r === 1 || r === 2) bonus += 16;
      return bonus;
    }

    case 'C': {
      // Pháo ưa cột trung tâm (Pháo đầu) và hàng sân nhà/bờ sông
      let bonus = centerDist === 0 ? 28 : (4 - centerDist) * 5;
      if (r === 7 || r === 5) bonus += 10;
      return bonus;
    }

    case 'N': {
      // Mã tránh góc/biên (col 0, 8), ưu tiên tiến lên khu vực giữa bàn
      let bonus = (4 - centerDist) * 10;
      if (col === 0 || col === 8) bonus -= 22;
      if (r >= 2 && r <= 6) bonus += 22;
      return bonus;
    }

    case 'A': {
      if (variant === 'mystery') {
        // Trong Cờ Úp, Sĩ đã lật có thể dâng cao phối hợp tấn công hoặc bảo vệ Tướng
        return isInPalace(row, col, color) ? 16 : (4 - centerDist) * 6 + (r <= 4 ? 14 : 4);
      }
      return r === 8 && col === 4 ? 18 : 6;
    }

    case 'B': {
      if (variant === 'mystery') {
        // Tượng đã lật qua sông kiểm soát trung tâm rất mạnh
        return (4 - centerDist) * 7 + (r <= 4 ? 22 : 8);
      }
      return r === 7 && col === 4 ? 18 : 6;
    }

    case 'P': {
      if (hasCrossedRiver(row, color)) {
        // Tốt qua sông cực giá trị khi tiến gần cung địch, nhưng tránh kẹt hàng đáy (r === 0)
        if (r === 0) return 35;
        return 100 + (5 - r) * 14 + (4 - centerDist) * 12;
      }
      // Tốt chưa qua sông: thưởng nhẹ cho Tốt cột 3, 5, 7 tiến lên
      return (6 - r) * 8 + (col === 2 || col === 4 || col === 6 ? 10 : 0);
    }
  }
}

/**
 * Tính giá trị kỳ vọng trung bình của một quân đang úp dựa CHỈ vào tập quân chưa lộ còn lại
 * (tuyệt đối không đọc actualType của quân úp).
 */
export function computeExpectedHiddenValue(
  state: GameState,
  targetColor: Color,
  viewerColor: Color,
): number {
  const pool = getRemainingHiddenPool(state, targetColor, viewerColor);
  let totalCount = 0;
  let totalValue = 0;

  const entries: readonly (readonly [Exclude<PieceType, 'K'>, number])[] = [
    ['R', pool.R],
    ['C', pool.C],
    ['N', pool.N],
    ['B', pool.B],
    ['A', pool.A],
    ['P', pool.P],
  ];

  for (const [type, count] of entries) {
    totalCount += count;
    totalValue += count * getPieceBaseValue(type, state.variant);
  }

  if (totalCount === 0) return 220;
  return Math.round(totalValue / totalCount);
}

/** Thưởng nhẹ cho vị trí mở quân úp có độ linh hoạt cao (ô Xe, Pháo, Mã) */
function getHiddenSlotBonus(slotType: PieceType): number {
  switch (slotType) {
    case 'R':
      return 18;
    case 'C':
      return 14;
    case 'N':
      return 10;
    case 'B':
      return 6;
    case 'A':
      return 4;
    case 'P':
      return 2;
    case 'K':
      return 0;
  }
}

/**
 * Đánh giá thế cờ theo góc nhìn của bên `perspectiveColor` (dương = có lợi cho perspectiveColor).
 * Với Cờ Tướng Úp, quân úp được định giá bằng giá trị kỳ vọng công bằng, KHÔNG đọc actualType.
 */
export function evaluateState(
  state: GameState,
  perspectiveColor: Color,
  viewerColor: Color = perspectiveColor,
): number {
  const redHiddenVal =
    state.variant === 'mystery'
      ? computeExpectedHiddenValue(state, 'red', viewerColor)
      : 0;
  const blackHiddenVal =
    state.variant === 'mystery'
      ? computeExpectedHiddenValue(state, 'black', viewerColor)
      : 0;

  let redScore = 0;
  let blackScore = 0;

  for (let i = 0; i < BOARD_SIZE; i += 1) {
    const piece: Piece | null = state.board[i] ?? null;
    if (!piece) continue;

    const { row, col } = fromIndex(i);
    let score = 0;

    if (piece.isRevealed) {
      score =
        getPieceBaseValue(piece.actualType, state.variant) +
        getPositionalBonus(piece.actualType, row, col, piece.color, state.variant);
      // Trong Cờ Tướng Úp, khuyến khích lật quân sớm để chiếm thông tin và khai triển lực lượng
      if (state.variant === 'mystery' && piece.actualType !== 'K') {
        score += 18;
      }
    } else {
      const expected = piece.color === 'red' ? redHiddenVal : blackHiddenVal;
      score = expected + getHiddenSlotBonus(piece.initialSlotType);
    }

    if (piece.color === 'red') {
      redScore += score;
    } else {
      blackScore += score;
    }
  }

  return perspectiveColor === 'red' ? redScore - blackScore : blackScore - redScore;
}
