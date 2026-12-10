# Đặc tả Chatbot AI — "Trợ lý Cờ Tướng"

## Mục tiêu

Khung chat trong web, giúp người dùng:
1. Hỏi luật chơi ("Pháo ăn quân thế nào?", "Lộ mặt tướng là gì?").
2. Hỏi về ván đang chơi ("Sao tôi không đi Mã được?", "Nước này có tốt không?", "Gợi ý nước tiếp theo").
3. Hướng dẫn dùng web (tạo phòng, đổi giao diện, xem lại ván).

Ngoài phạm vi: trò chuyện không liên quan cờ/web → từ chối lịch sự, kéo về chủ đề.

## Kiến trúc

```
[ChatPanel (client)] --POST /api/chat {messages, fen, moveHistory}--> [Route handler (server)]
        ^                                                                    |
        |<------------------- stream text (SSE) -----------------------------|
                                                                             v
                                                        Claude API (@anthropic-ai/sdk, streaming)
                                                             |  tool_use
                                                             v
                                                 Tools chạy trên server, dùng src/engine
```

- Client gửi lịch sử chat + thế cờ hiện tại (FEN) + danh sách nước đã đi.
- Server **không tin** FEN từ client một cách mù quáng: validate bằng engine, FEN lỗi → bỏ qua phần ván cờ.
- Server gọi Claude với streaming; khi Claude gọi tool, server chạy tool bằng engine rồi gửi kết quả lại (vòng lặp tool, tối đa 5 lượt).

## Cấu hình model

| Tham số | Giá trị | Ghi chú |
|---|---|---|
| model | `claude-opus-5-5` | Mặc định. Đổi sang `claude-sonnet-5-5` hoặc `claude-haiku-5-5` nếu nhóm cần giảm chi phí — đo chất lượng bằng bộ câu hỏi mẫu trước khi đổi |
| effort (`output_config.effort`) | `low` | Chat hỏi đáp, cần nhanh; tăng lên `medium` nếu câu trả lời phân tích ván cờ chưa tốt |
| thinking | để mặc định (adaptive) | Opus 5.5 không tắt được thinking |
| max_tokens | 4096 | Câu trả lời chat nên ngắn |
| streaming | bật | Hiện chữ dần, tránh timeout |
| fallbacks | `"default"` (beta `server-side-fallback-2026-07-01`) | Tự chuyển model khi bị từ chối do bộ lọc an toàn nhầm |
| prompt caching | `cache_control` trên system prompt + tools | System prompt phải cố định, không chèn dữ liệu động |

Xác thực: biến môi trường `ANTHROPIC_API_KEY` (server). Mỗi thành viên dùng key/workspace riêng khi dev.

## System prompt (khung)

```
Bạn là "Trợ lý Cờ Tướng" của web C-TuongFun. Trả lời bằng tiếng Việt, ngắn gọn, thân thiện.
Phạm vi: luật Cờ Tướng, phân tích ván đang chơi, hướng dẫn dùng web.
- Muốn biết thế cờ hiện tại thì gọi tool get_board_state; không tự đoán vị trí quân.
- Muốn khẳng định một nước có hợp lệ hay không thì gọi tool check_move.
- Gợi ý nước đi thì gọi suggest_moves và giải thích lý do bằng lời dễ hiểu.
- Gọi tên quân bằng tiếng Việt (Tướng, Sĩ, Tượng, Mã, Xe, Pháo, Tốt), tọa độ dạng UCCI (vd. h2e2).
- Câu hỏi ngoài phạm vi: nói rõ bạn chỉ hỗ trợ về Cờ Tướng và web này.
- Trong ván xếp hạng với người thật, không gợi ý nước đi (chỉ giải thích luật).
<luật cờ tóm tắt: cách đi từng quân, lộ mặt tướng, điều kiện thắng/hòa>
<hướng dẫn dùng web — FAQ>
```

## Tools

| Tool | Input | Output | Ghi chú |
|---|---|---|---|
| `get_board_state` | — | FEN, bên đang đi, danh sách quân theo tọa độ, đang bị chiếu? | Lấy từ thế cờ server đã validate |
| `check_move` | `{ move: "h2e2" }` | hợp lệ / không + lý do (cản chân mã, lộ mặt tướng...) | Dùng engine |
| `list_legal_moves` | `{ square?: "b0" }` | danh sách nước hợp lệ (của 1 quân hoặc tất cả) | |
| `suggest_moves` | `{ count?: 1..3 }` | các nước tốt nhất kèm điểm đánh giá | Dùng `src/ai`, giới hạn thời gian tính 1s. **Tắt trong ván xếp hạng** |

Mọi tool: `strict: true`, schema có `additionalProperties: false`; server validate lại bằng zod.

## An toàn & chi phí

- Rate limit: 10 tin nhắn/phút/IP, tin nhắn ≤ 1000 ký tự, lịch sử gửi lên tối đa 20 tin gần nhất.
- Xử lý `stop_reason`: `refusal` → câu báo lỗi thân thiện; `max_tokens` → thêm "(câu trả lời bị cắt)".
- Lỗi API (429, 5xx, mất mạng): SDK tự retry; hết retry → báo "Trợ lý đang bận, thử lại sau".
- Theo dõi `usage` (input/output/cache_read tokens) mỗi request để ước tính chi phí; nếu `cache_read_input_tokens` luôn = 0 thì system prompt đang bị thay đổi giữa các request.

## Kiểm thử

- Unit: từng tool với FEN cụ thể; route handler với client Claude mock (kiểm tra vòng lặp tool, xử lý refusal, rate limit).
- E2E: mock `/api/chat` trả stream cố định; kiểm tra UI hiện chữ dần, nút gửi bị khóa khi đang trả lời.
- Chất lượng: `src/chatbot/evals/questions.json` (~30 câu hỏi mẫu + ý cần có trong câu trả lời). Chạy tay trước khi đổi prompt/model, ghi kết quả vào PR.
