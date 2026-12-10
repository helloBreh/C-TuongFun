# `src/chatbot/` — Trợ lý AI Cờ Tướng Úp (Server-only)

Module chạy **chỉ trên server** (gọi từ `src/app/api/chat/route.ts`), tích hợp `@anthropic-ai/sdk` với streaming SSE, prompt caching và tool-use.

## Thành phần

- `system-prompt.ts`: Prompt tiếng Việt cố định (bật `cache_control: ephemeral`).
- `tools.ts`: 4 công cụ `get_board_state`, `check_move`, `list_legal_moves`, `suggest_moves` validate bằng `zod`, gọi trực tiếp `src/engine` và `src/ai`. Tự động che `actualType` của quân úp và tắt `suggest_moves` trong ván xếp hạng.
- `rate-limit.ts`: Giới hạn 10 tin nhắn / phút / IP.
- `claude-service.ts`: Streaming + vòng lặp tool tối đa 5 lượt + xử lý `refusal` / `max_tokens` + client injectable để test mock 100%.
- `chat-handler.ts`: Handler xử lý HTTP POST (rate limit, validate JSON/Zod, SSE streaming) được dùng bởi `src/app/api/chat/route.ts`.
- `local-fallback.ts`: Trợ lý cục bộ dùng trực tiếp `src/engine` và `src/ai` giúp khung chat & câu hỏi nhanh hoạt động mượt ngay cả khi chưa cấu hình `ANTHROPIC_API_KEY`.
- `evals/questions.json`: 30 câu hỏi mẫu tiếng Việt để đánh giá chất lượng prompt/model.
