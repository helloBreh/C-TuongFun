# `src/app/` — Next.js App Router & API Routes

- `layout.tsx`: Font chữ chuẩn Stitch (`Noto Serif`, `Be Vietnam Pro`, `Noto Serif SC`) và metadata tiếng Việt.
- `globals.css`: Biến màu CSS (`--color-*`) cho chế độ sáng/tối và hiệu ứng lật quân 3D / cảnh báo chiếu.
- `page.tsx`: Trang chủ hiển thị màn hình chơi Cờ Tướng Úp (`XiangqiGame`).
- `api/chat/route.ts`: Endpoint `POST /api/chat` streaming SSE cho Trợ lý AI Claude (`ANTHROPIC_API_KEY` server-only).
