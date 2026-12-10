import { describe, expect, it } from 'vitest';
import { toIndex } from './coordinates';
import { parseFen } from './fen';
import { applyMove, applyUcciMove, getGameStatus } from './game';
import { areKingsFacing, getLegalMoves, isKingInCheck, validateUcciMove } from './moves';

function mustParse(fen: string) {
  const res = parseFen(fen);
  if (!res.ok) throw new Error(res.error);
  return res.state;
}

describe('moves — Cờ Tướng chuẩn & Cờ Tướng Úp', () => {
  it('chặn cản chân Mã và trả về lý do BLOCKED_HORSE_LEG', () => {
    // Mã Đỏ tại e4 (row 5, col 4), quân chắn tại e5 (row 4, col 4)
    const state = mustParse('4k4/9/9/9/4P4/4N4/9/9/9/3K5 w - - 0 1');
    const blocked = validateUcciMove(state, 'e4d6');
    expect(blocked.valid).toBe(false);
    expect(blocked.reason).toBe('BLOCKED_HORSE_LEG');

    const ok = validateUcciMove(state, 'e4c5');
    expect(ok.valid).toBe(true);
  });

  it('chặn cản mắt Tượng và kiểm tra quy tắc qua sông giữa standard vs mystery', () => {
    // Tượng Đỏ tại e4 (row 5, col 4) muốn sang c6 (row 3, col 2) - vượt sông
    const stdState = mustParse('4k4/9/9/9/9/4B4/9/9/9/3K5 w - - 0 1');
    const stdCross = validateUcciMove(stdState, 'e4c6');
    expect(stdCross.valid).toBe(false);
    expect(stdCross.reason).toBe('CANNOT_CROSS_RIVER');

    // Trong Cờ Tướng Úp (hậu tố m), Tượng ĐÃ LẬT được vượt sông
    const mysteryState = mustParse('4k4/9/9/9/9/4B4/9/9/9/3K5 w - - 0 1 m');
    const mysteryCross = validateUcciMove(mysteryState, 'e4c6');
    expect(mysteryCross.valid).toBe(true);

    // Nhưng vẫn bị cản mắt Tượng nếu ô d5 (row 4, col 3) có quân
    const blockedEyeState = mustParse('4k4/9/9/9/3p5/4B4/9/9/9/3K5 w - - 0 1 m');
    const blockedEye = validateUcciMove(blockedEyeState, 'e4c6');
    expect(blockedEye.valid).toBe(false);
    expect(blockedEye.reason).toBe('BLOCKED_ELEPHANT_EYE');
  });

  it('Sĩ đã lật trong Cờ Tướng Úp được phép ra khỏi cung và trực tiếp chiếu Tướng đối phương', () => {
    // Sĩ Đỏ đã lật tại d8 (row 1, col 3) ở ngoài cung Đỏ và nằm sát Tướng Đen tại e9 (row 0, col 4)
    const state = mustParse('4k4/3A5/9/9/9/9/9/9/9/3K5 b - - 0 1 m');
    expect(isKingInCheck(state.board, 'black', 'mystery')).toBe(true);

    // Sĩ Đỏ tại d2 (row 7, col 3) trong Cờ Tướng Úp có thể bước ra c3 (row 6, col 2) ngoài cung
    const redTurn = mustParse('4k4/9/9/9/9/9/9/3A5/9/3K5 w - - 0 1 m');
    expect(validateUcciMove(redTurn, 'd2c3').valid).toBe(true);

    // Còn trong Cờ Tướng thường thì bị cấm ra khỏi cung
    const stdTurn = mustParse('4k4/9/9/9/9/9/9/3A5/9/3K5 w - - 0 1');
    const res = validateUcciMove(stdTurn, 'd2c3');
    expect(res.valid).toBe(false);
    expect(res.reason).toBe('OUT_OF_PALACE');
  });

  it('Tượng đã lật trong Cờ Tướng Úp có thể vượt sông chiếu Tướng đối phương', () => {
    // Tượng Đỏ tại c7 (row 2, col 2) chiếu Tướng Đen tại e9 (row 0, col 4), mắt d8 trống
    const state = mustParse('4k4/9/2B6/9/9/9/9/9/9/3K5 b - - 0 1 m');
    expect(isKingInCheck(state.board, 'black', 'mystery')).toBe(true);
  });

  it('quân úp đi nước đầu theo ô xuất phát rồi tự động lật ngửa thành quân thật', () => {
    // Quân úp Đỏ tại ô Xe a0 (row 9, col 0), bản chất thật là Mã (N); Tướng Đỏ tại d0 tránh lộ mặt
    const state = mustParse('4k4/9/9/9/9/9/9/9/9/[R:N]2K5 w - - 0 1 m');

    // Nước đầu đi thẳng như Xe tới a4 (row 5, col 0) -> hợp lệ và lật thành Mã!
    const step1 = applyUcciMove(state, 'a0a4');
    expect(step1).not.toBeNull();
    expect(step1!.move.revealed).toBe(true);
    expect(step1!.move.revealedType).toBe('N');

    const landed = step1!.state.board[toIndex(5, 0)];
    expect(landed?.isRevealed).toBe(true);
    expect(landed?.actualType).toBe('N');

    // Đến lượt Đen đi 1 nước bất kỳ (e9f9), sau đó quân tại a4 phải đi theo luật Mã, không đi thẳng như Xe được nữa
    const step2 = applyUcciMove(step1!.state, 'e9f9');
    expect(step2).not.toBeNull();

    expect(validateUcciMove(step2!.state, 'a4a8').valid).toBe(false);
    expect(validateUcciMove(step2!.state, 'a4b6').valid).toBe(true);
  });

  it('quân úp ở ô Sĩ (d0) chỉ đi trong cung như Sĩ ở nước đầu tiên', () => {
    const state = mustParse('4k4/9/9/9/9/9/9/9/9/3[A:R]K4 w - - 0 1 m');
    // Chỉnh Tướng Đen sang d9 để tránh lộ mặt khi test ô Sĩ
    const safeState = mustParse('3k5/9/9/9/9/9/9/9/9/3[A:R]K4 w - - 0 1 m');
    expect(state.variant).toBe('mystery');
    // Đi c1 (ngoài cung) phải bị chặn dù bản chất là Xe
    expect(validateUcciMove(safeState, 'd0c1').valid).toBe(false);
    // Đi e1 (vào tâm cung) hợp lệ và lật thành Xe
    const res = applyUcciMove(safeState, 'd0e1');
    expect(res).not.toBeNull();
    expect(res!.move.revealedType).toBe('R');
  });

  it('Pháo cần đúng 1 ngòi để ăn quân và không nhảy qua quân khi di chuyển thường', () => {
    const state = mustParse('4k4/9/9/4p4/9/4P4/9/4C4/9/3K5 w - - 0 1');
    // Ăn p tại e6 qua ngòi P tại e4 -> hợp lệ
    expect(validateUcciMove(state, 'e2e6').valid).toBe(true);
    // Di chuyển thường tới e5 (nhảy qua ngòi P tại e4) -> bị chặn
    const blocked = validateUcciMove(state, 'e2e5');
    expect(blocked.valid).toBe(false);
    expect(blocked.reason).toBe('CANNON_BLOCKED');
    // Ăn p không có ngòi -> CANNON_NEEDS_SCREEN
    const noScreen = mustParse('4k4/9/9/9/9/4p4/9/4C4/9/3K5 w - - 0 1');
    const needsScreen = validateUcciMove(noScreen, 'e2e4');
    expect(needsScreen.valid).toBe(false);
    expect(needsScreen.reason).toBe('CANNON_NEEDS_SCREEN');
  });

  it('Tốt không được đi lùi và không đi ngang trước khi qua sông', () => {
    const state = mustParse('4k4/9/9/9/9/9/4P4/9/9/3K5 w - - 0 1');
    expect(validateUcciMove(state, 'e3e2').reason).toBe('PAWN_BACKWARD');
    expect(validateUcciMove(state, 'e3d3').reason).toBe('PAWN_SIDEWAYS_BEFORE_RIVER');
    expect(validateUcciMove(state, 'e3e4').valid).toBe(true);

    // Sau khi qua sông tại e5 (row 4) được đi ngang
    const crossed = mustParse('4k4/9/9/9/4P4/9/9/9/9/3K5 w - - 0 1');
    expect(validateUcciMove(crossed, 'e5d5').valid).toBe(true);
    expect(validateUcciMove(crossed, 'e5f5').valid).toBe(true);
  });

  it('cấm lộ mặt Tướng (FLYING_GENERAL)', () => {
    const state = mustParse('4k4/9/9/9/9/4R4/9/9/9/4K4 w - - 0 1');
    expect(areKingsFacing(state.board)).toBe(false);

    // Xe Đỏ rời cột e sang d4 làm 2 Tướng đối mặt nhau -> cấm
    const illegal = validateUcciMove(state, 'e4d4');
    expect(illegal.valid).toBe(false);
    expect(illegal.reason).toBe('FLYING_GENERAL');
  });

  it('nhận diện chính xác chiếu bí (checkmate) và khốn bí (stalemate)', () => {
    // Chiếu bí kinh điển bằng 2 Xe
    const mateState = mustParse('3k5/4R4/3R5/9/9/9/9/9/9/4K4 b - - 0 1');
    expect(getLegalMoves(mateState)).toHaveLength(0);
    expect(getGameStatus(mateState)).toBe('checkmate');

    // Khốn bí: Tướng Đen tại d9 không bị chiếu nhưng d9->e9 lộ mặt Tướng Đỏ tại e0, d9->d8 bị Xe a8 khóa
    const pureStale = mustParse('3k5/R8/9/9/9/9/9/9/9/4K4 b - - 0 1');
    expect(isKingInCheck(pureStale.board, 'black', 'standard')).toBe(false);
    expect(getLegalMoves(pureStale)).toHaveLength(0);
    expect(getGameStatus(pureStale)).toBe('stalemate');
  });

  it('applyMove đảm bảo bất biến hoàn toàn (không mutate state cũ)', () => {
    const state = mustParse('4k4/9/9/9/9/9/9/9/9/[R:N]2K5 w - - 0 1 m');
    const legal = getLegalMoves(state, toIndex(9, 0));
    const move = legal[0]!;
    const next = applyMove(state, move);

    expect(state.board[toIndex(9, 0)]?.isRevealed).toBe(false);
    expect(state.turn).toBe('red');
    expect(next.board[toIndex(9, 0)]).toBeNull();
    expect(next.board[move.to]?.isRevealed).toBe(true);
    expect(next.turn).toBe('black');
  });

  it('chẩn đoán chính xác các lỗi đầu vào và tự để Tướng bị chiếu (LEAVES_KING_IN_CHECK)', () => {
    // Tướng Đỏ tại e0, Xe Đen tại a0 đang chiếu Tướng Đỏ; Tốt Đỏ tại i3 không đỡ chiếu được
    const checkState = mustParse('3k5/9/9/9/9/9/8P/9/9/r3K4 w - - 0 1');
    expect(validateUcciMove(checkState, 'xx').reason).toBe('INVALID_FORMAT');
    expect(validateUcciMove(checkState, 'e0e0').reason).toBe('SAME_SQUARE');
    expect(validateUcciMove(checkState, 'b0b1').reason).toBe('NO_PIECE');
    expect(validateUcciMove(checkState, 'a0a1').reason).toBe('WRONG_TURN');
    expect(validateUcciMove(checkState, 'i3i4').reason).toBe('LEAVES_KING_IN_CHECK');

    // Tướng Đỏ tại d0 đi c0 ra ngoài cung -> OUT_OF_PALACE; ăn quân mình -> OWN_PIECE_TARGET
    const palaceState = mustParse('4k4/9/9/9/9/9/9/9/3P5/3K5 w - - 0 1');
    expect(validateUcciMove(palaceState, 'd0c0').reason).toBe('OUT_OF_PALACE');
    expect(validateUcciMove(palaceState, 'd0d1').reason).toBe('OWN_PIECE_TARGET');
    expect(validateUcciMove(palaceState, 'd0e2').reason).toBe('INVALID_PATTERN');
  });
});
