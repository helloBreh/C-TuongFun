# `src/engine/` — Lõi luật Cờ Tướng Úp & Cờ Tướng

Module TypeScript thuần, **không phụ thuộc React, Next.js, DOM hay mạng**. Toàn bộ trạng thái bàn cờ là **bất biến (immutable)**.

## Thành phần chính

- `types.ts`: Kiểu dữ liệu lõi (`GameState`, `Piece`, `PublicPiece`, `Move`, `GameVariant`, `GameStatus`).
- `constants.ts`: Hằng số bàn cờ 9×10, tập 15 quân úp mỗi bên, chữ Hán phân biệt Đỏ/Đen, FEN chuẩn.
- `coordinates.ts`: Chuyển đổi chỉ số 0..89 ↔ tọa độ UCCI (`a0`..`i9`), kiểm tra cung và sông.
- `fen.ts`: Parse/serialize cả FEN Cờ Tướng chuẩn và Extended Mystery FEN (`[slot:actual]` + hậu tố `m`).
- `moves.ts`: Bộ sinh nước đi hợp lệ cho cả `mystery` (quân úp đi theo ô xuất phát, Sĩ/Tượng lật tự do toàn bàn) và `standard`, kiểm tra chiếu, lộ mặt tướng, chẩn đoán lỗi nước đi.
- `game.ts`: `createMysteryGameState`, `createStandardGameState`, `applyMove`, `getGameStatus`, `getRemainingHiddenPool`, `toPublicBoard`.
- `perft.ts`: Kiểm chứng số nước đi theo độ sâu (`44 / 1 920 / 79 666 / 3 290 240` cho độ sâu 1–4 từ thế cờ chuẩn).
