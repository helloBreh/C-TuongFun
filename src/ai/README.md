# `src/ai/` — Bot đánh Cờ Tướng Úp & Gợi ý nước đi

Module AI thuần TypeScript, sử dụng trực tiếp `src/engine/`.

## Đặc điểm chính

- **Đánh giá công bằng cho Cờ Tướng Úp (`evaluate.ts`):** Tuyệt đối không đọc `actualType` của các quân đang úp. Giá trị quân úp được tính bằng kỳ vọng toán học trên tập quân chưa lộ còn lại (`getRemainingHiddenPool`), cộng thưởng vị trí mở quân (`initialSlotType`).
- **Tìm kiếm Alpha-Beta + Iterative Deepening (`search.ts`):** Hỗ trợ giới hạn thời gian (`timeLimitMs`), sắp xếp nước đi MVV-LVA, 3 mức độ (`easy` / `medium` / `hard`), và hàm `suggestTopMoves` phục vụ nút gợi ý mũi tên trên bàn cờ cũng như tool `suggest_moves` của Chatbot AI.
- **Chống rò rỉ thông tin khi duyệt cây:** `sanitizeStateForSearch` ẩn toàn bộ `actualType` của quân úp trước khi duyệt cây tìm kiếm.
- **Web Worker (`ai.worker.ts`, `ai-client.ts`):** Chạy tính toán nước đi AI và gợi ý trên luồng nền để giữ giao diện và toàn bộ animation mượt 60fps.
