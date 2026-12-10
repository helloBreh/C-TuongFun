# Cờ Tướng Úp (CoTuongUp-Fun)

Ứng dụng web chơi **Cờ Tướng Úp (Mystery Xiangqi)** và **Cờ Tướng Cổ Điển**, kết hợp giao diện lấy cảm hứng trực tiếp từ 4 ảnh thiết kế (Gỗ sơn mài, Giấy dó cổ điển, Quân Hồi văn Cổ điển Trung Quốc, Quân Sơn mài 3D, Quân Ngọc bích gỗ viền, hào quang nước đi cuối & mũi tên gợi ý) cùng tiêu chuẩn kỹ thuật của `C-TuongFun/CLAUDE.md`.

## Tính năng nổi bật

- **Luật Cờ Tướng Úp chuẩn xác (`src/engine/`):**
  - 2 Tướng ngửa, 15 quân úp xáo trộn ngẫu nhiên mỗi bên.
  - Nước đầu của quân úp đi đúng quy tắc ô xuất phát rồi tự động lật ngửa (kèm hiệu ứng lật 3D).
  - Sau khi lật, **Sĩ** tự do ra khỏi cung đi chéo toàn bàn và **Tượng** tự do vượt sông (vẫn bị cản mắt) — cả hai đều có thể trực tiếp chiếu Tướng.
  - Hỗ trợ song song chế độ **Cờ Tướng Thường** và kiểm chứng perft chuẩn (`44 / 1 920 / 79 666 / 3 290 240`).
- **Bộ giao diện 4 ảnh mẫu dựng hoàn toàn bằng SVG (`src/components/` & `src/styles/themes.ts`):**
  - **3 Bàn cờ:** *Gỗ sơn mài* (vân gỗ & mắt gỗ procedural), *Giấy dó cổ điển* (khung đôi viền đỏ đất), *Gỗ truyền thống*.
  - **4 Bộ quân cờ:** *Cổ điển Trung Quốc* (viền Hồi văn 回文 24 đoạn), *Sơn mài hiện đại* (khối nổi 3D viền trắng), *Ngọc bích gỗ viền* (viền gỗ 3D, lòng xanh ngọc & đỏ gạch), *Giấy dó mực son*.
  - **Chỉ báo trực quan:** Thước tọa độ `1..9` / `9..1`, hào quang tròn vàng kem cho nước vừa đi, mũi tên gợi ý màu cam, ấn triện riêng cho quân úp.
- **AI Bot công bằng (`src/ai/`):** Alpha-Beta + Iterative Deepening + đánh giá kỳ vọng toán học cho quân úp (chứng minh không đọc trộm quân bí mật bằng unit test).
- **Trợ lý AI Claude (`src/chatbot/` & `src/app/api/chat/route.ts`):** Streaming SSE, prompt caching, 4 tool (`get_board_state`, `check_move`, `list_legal_moves`, `suggest_moves`) validate bằng `zod`, rate limit 10 tin/phút/IP.

## Cài đặt & Chạy local

```bash
cp .env.example .env.local
# (Tùy chọn) điền ANTHROPIC_API_KEY vào .env.local để kích hoạt Trợ lý Claude AI
npm install
npm run dev
```

Mở `http://127.0.0.1:3000`.

## Kiểm thử & Chất lượng

```bash
npm run lint
npm run typecheck
npm test -- --coverage
npm run build
npm run test:e2e
```
