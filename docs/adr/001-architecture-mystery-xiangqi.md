# ADR-001: Kiến trúc Web Cờ Tướng Úp (Mystery Xiangqi) theo chuẩn C-TuongFun

- **Trạng thái:** Đã duyệt
- **Ngày:** 2026-12-10

## Bối cảnh

Xây dựng ứng dụng web chơi **Cờ Tướng Úp** (Mystery Xiangqi / 揭棋) có giao diện lấy cảm hứng trực tiếp từ 4 ảnh mẫu (bàn cờ gỗ sơn mài, bàn giấy kem viền đỏ, bộ quân Hồi văn cổ điển Trung Quốc, bộ quân sơn mài 3D, bộ quân ngọc bích viền gỗ, hào quang nước đi cuối, mũi tên gợi ý) đồng thời tuân thủ chặt chẽ tech stack và chuẩn kỹ thuật trong `C-TuongFun/CLAUDE.md`.

## Quyết định kiến trúc

1. **Một engine thuần TypeScript duy nhất hỗ trợ hai biến thể (`mystery` & `standard`):**
   - Toàn bộ luật cờ nằm trong `src/engine/`, **không import** React, Next.js, DOM hay network.
   - Mọi hàm biến đổi trạng thái (`applyMove`, `createInitialState`) là **bất biến (immutable)**, trả về đối tượng mới.
   - Biến thể mặc định là `mystery` (Cờ Tướng Úp):
     - Chỉ 2 quân Tướng ngửa ban đầu; 15 quân còn lại mỗi bên xáo trộn ngẫu nhiên và đặt úp trên 15 vị trí xuất phát.
     - Quân úp đi nước đầu tiên theo quy tắc của ô xuất phát (`initialSlotType`), sau đó lập tức lật ngửa thành `actualType`.
     - Sau khi lật, **Sĩ** được phép đi chéo 1 ô ra khỏi cung khắp bàn cờ; **Tượng** được phép đi chéo 2 ô vượt sông khắp bàn cờ (vẫn bị cản mắt Tượng).
     - Luật lộ mặt tướng, chiếu, chiếu bí và khốn bí (hết nước đi = thua) áp dụng đầy đủ.
   - Biến thể `standard` (Cờ Tướng truyền thống) dùng chung cơ chế tọa độ, kiểm tra chiếu và FEN chuẩn — đảm bảo kiểm chứng chính xác **perft** từ thế ban đầu (`44 / 1 920 / 79 666 / 3 290 240` cho độ sâu 1–4).

2. **Định dạng Extended Mystery FEN:**
   - Tương thích 100% với FEN Cờ Tướng chuẩn cho chế độ `standard`.
   - Mở rộng cho chế độ `mystery`: quân úp được mã hóa dưới dạng `[slot:actual]` (ví dụ `[R:p]` là quân Đỏ đang úp tại ô Xe nhưng bản chất là Tốt, `[c:r]` là quân Đen úp tại ô Pháo bản chất là Xe), kèm hậu tố variant `m` ở cuối chuỗi FEN.
   - Hàm `redactStateForColor` che `actualType` của quân úp khi gửi thông tin công khai (ví dụ cho AI hoặc chatbot), chống gian lận.

3. **AI Bot công bằng cho Cờ Tướng Úp (`src/ai/`):**
   - Sử dụng Alpha-Beta Pruning + Iterative Deepening + MVV-LVA ordering với giới hạn thời gian cấu hình được (mặc định ≤ 1s cho gợi ý chatbot, 3 mức Dễ / Trung bình / Khó khi đấu máy).
   - **Không gian lận:** Khi đánh giá quân úp chưa lật, AI **không đọc** `actualType` của quân úp mà tính **giá trị kỳ vọng (expected value)** dựa trên tập quân chưa lộ còn lại của mỗi bên cộng với giá trị chiến thuật của vị trí mở quân (`initialSlotType`).

4. **Chatbot AI server-only (`src/chatbot/` + `src/app/api/chat/route.ts`):**
   - Dùng `@anthropic-ai/sdk` chạy hoàn toàn phía server với `ANTHROPIC_API_KEY`.
   - Hỗ trợ streaming SSE, prompt caching (`cache_control`), vòng lặp tool tối đa 5 lượt (`get_board_state`, `check_move`, `list_legal_moves`, `suggest_moves`) validate đầu vào bằng `zod`, rate limit 10 tin nhắn/phút/IP.
   - Tách client Claude thành dependency có thể inject để test unit 100% bằng mock, không gọi API thật trong CI.

5. **Hệ thống giao diện & Token (`docs/design-system/DESIGN.md` + `src/styles/themes.ts`):**
   - Dựng 3 giao diện bàn cờ và 4 bộ quân cờ hoàn toàn bằng **SVG vector** (kể cả vân gỗ sơn mài procedural và vòng viền Hồi văn 24 đoạn tính theo tọa độ cực) để sắc nét trên mọi độ phân giải và không phụ thuộc ảnh bitmap rời.
   - Toàn bộ văn bản hiển thị tiếng Việt gom tập trung tại `src/i18n/vi.ts`.

## Hệ quả

- Dễ đạt coverage ≥ 95% cho `src/engine/` và ≥ 70% toàn dự án bằng Vitest.
- Dễ mở rộng thêm chế độ chơi trực tuyến (WebSocket) trong tương lai vì trạng thái bàn cờ đã bất biến và có sẵn cơ chế ẩn thông tin (`redactStateForColor`) chống lộ bài quân úp.
