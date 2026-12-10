# `src/components/` — Giao diện Cờ Tướng Úp

Toàn bộ giao diện sử dụng token màu từ `src/styles/themes.ts` và `src/app/globals.css`, văn bản tiếng Việt từ `src/i18n/vi.ts`.

## Thành phần

- `XiangqiGame.tsx`: Màn hình chính tích hợp điều khiển ván đấu (Cờ Úp / Cờ Thường, Đấu với Máy / 2 Người, 3 mức AI, Gợi ý mũi tên, Đi lại, Xoay bàn, Sáng/Tối).
- `Board.tsx`: Bàn cờ SVG 9×10 hỗ trợ 3 giao diện (*Gỗ sơn mài*, *Giấy dó cổ điển*, *Gỗ truyền thống*), thước tọa độ `1..9` / `9..1`, dấu hoa thị chữ L, hào quang nước vừa đi và mũi tên gợi ý màu cam.
- `Piece.tsx`: 4 bộ quân SVG (*Cổ điển Trung Quốc* viền Hồi văn 24 đoạn, *Sơn mài hiện đại* 3D, *Ngọc bích gỗ viền* 3D, *Giấy dó mực son*) kèm thiết kế mặt sau Quân Úp và hiệu ứng lật 3D.
- `ThemeSelectorModal.tsx`: Thư viện chọn giao diện trực quan mô phỏng thẻ xem trước 2×3 và xem trước bàn cờ.
- `CapturedTray.tsx`, `MoveHistory.tsx`, `ChatPanel.tsx`, `RulesModal.tsx`: Các panel phụ hỗ trợ trải nghiệm thi đấu và Trợ lý AI streaming SSE.
