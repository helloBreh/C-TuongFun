# C-TuongFun — Web chơi Cờ Tướng

Web chơi Cờ Tướng (Xiangqi) online: chơi với máy / với người, kèm chatbot AI (Claude) hỗ trợ người dùng (luật chơi, giải thích nước đi, hướng dẫn dùng web).
Repo: https://github.com/helloBreh/C-TuongFun — nhóm 4 người. **Mỗi lần đẩy code: push lên nhánh riêng rồi mở Pull Request vào `main`, không bao giờ push thẳng vào `main`.**
File này là luật chung cho mọi người và mọi AI agent làm việc trong repo.

> Trạng thái: **mới setup, chưa có code**. Mục "Tech stack" là đề xuất — nhóm chốt trước khi scaffold, rồi sửa file này.

## Tech stack (đề xuất)

| Phần | Lựa chọn |
|---|---|
| Framework | Next.js (App Router) + TypeScript strict |
| UI | Tailwind CSS, token lấy từ `docs/design-system/DESIGN.md` (Stitch) |
| Engine cờ | TypeScript thuần trong `src/engine/` — không phụ thuộc React/Next |
| Chatbot | `@anthropic-ai/sdk`, gọi từ server (route handler), streaming — xem `docs/chatbot.md` |
| Unit test | Vitest |
| E2E test | Playwright |
| Package manager | npm (Node ≥ 22) |
| CI | GitHub Actions (`.github/workflows/ci.yml`) |

## Cấu trúc thư mục (dự kiến)

```
src/
  engine/      # luật cờ: bàn cờ, sinh nước đi, chiếu, chiếu bí, FEN — logic thuần, test 100%
  ai/          # bot đánh cờ (minimax/alpha-beta) — dùng engine
  chatbot/     # system prompt, tools, gọi Claude API (chỉ chạy server)
  app/         # Next.js routes, API routes (app/api/chat/route.ts)
  components/  # UI: Board, Piece, MoveList, ChatPanel...
tests/e2e/     # Playwright
docs/          # design system, spec chatbot, quyết định kiến trúc (docs/adr/)
```

## Phương pháp phát triển

1. **Issue trước, code sau.** Mỗi việc là 1 GitHub issue có tiêu chí hoàn thành (acceptance criteria). Không code việc không có issue.
2. **Nhánh & PR**
   - `main` luôn chạy được, được bảo vệ: chỉ merge qua PR, CI xanh, ≥ 1 người review.
   - Tên nhánh: `feat/<issue>-mo-ta-ngan`, `fix/...`, `chore/...`, `docs/...`.
   - Commit theo Conventional Commits: `feat(engine): sinh nước đi cho Pháo`.
   - PR nhỏ (< ~400 dòng thay đổi), 1 PR = 1 mục đích. Squash merge.
3. **TDD cho logic.** Engine, AI, chatbot tools: viết test fail trước → code cho pass → refactor. UI: test hành vi quan trọng bằng Playwright.
4. **Plan trước khi làm việc lớn.** Thay đổi > 3 file hoặc đụng kiến trúc: viết plan (Plan mode) và ghi quyết định vào `docs/adr/NNN-ten.md`.
5. **Definition of Done:** test pass, `lint` + `typecheck` sạch, UI đúng design system, có test cho bug đã fix, docs cập nhật nếu đổi hành vi.

## Luật code

- TypeScript `strict`, không dùng `any` (dùng `unknown` + thu hẹp kiểu).
- `src/engine/` là logic thuần: không import React, Next, DOM, network. Trạng thái bất biến (trả object mới, không mutate).
- Tên biến/hàm/file bằng tiếng Anh; comment và docs được viết tiếng Việt.
- Không hard-code màu, font, khoảng cách trong component — dùng token của design system.
- Mọi text hiển thị cho người dùng là tiếng Việt, gom vào một chỗ (chuẩn bị i18n).
- Không commit secret. Key chỉ nằm trong `.env.local` (đã gitignore); thêm biến mới thì cập nhật `.env.example`.
- `ANTHROPIC_API_KEY` chỉ dùng ở server, không bao giờ để lộ ra client (không prefix `NEXT_PUBLIC_`).

## Lệnh (sau khi scaffold)

```
npm run dev         # chạy local
npm run lint        # ESLint
npm run typecheck   # tsc --noEmit
npm test            # Vitest (unit)
npm run test:e2e    # Playwright
```

Trước khi báo "xong" một việc: chạy `lint`, `typecheck`, `test`. Đụng UI thì chạy thêm `test:e2e`.

## Tài liệu chung

- Design system: `docs/design-system/DESIGN.md` (định dạng Stitch) — nguồn duy nhất cho màu, font, khoảng cách.
- Chatbot AI: `docs/chatbot.md`.
- Quyết định kiến trúc: `docs/adr/`.

## Test tự động

- Unit (Vitest): file `*.test.ts` đặt cạnh file nguồn. E2E (Playwright): `tests/e2e/`.
- Thế cờ trong test khai báo bằng FEN. Engine phải ra đúng số perft từ thế ban đầu (44 / 1 920 / 79 666 / 3 290 240 cho độ sâu 1–4).
- Test chatbot luôn mock Claude API, không gọi API thật trong CI.
- Mỗi bug fix kèm một test tái hiện bug. Coverage tối thiểu: `src/engine` 95%, toàn project 70%.
- CI (`.github/workflows/ci.yml`) chạy trên mọi PR; chỉ merge khi CI xanh.

## Cấu hình cá nhân

Skills, MCP server, `.claude/` và `CLAUDE.local.md` là cấu hình riêng của từng người, không commit (đã có trong `.gitignore`).

## Những điều KHÔNG làm

- Không push thẳng vào `main`, không `--force` lên nhánh chung, không bỏ qua hook (`--no-verify`).
- Không tắt/skip test để CI xanh. Test sai thì sửa test và ghi lý do trong PR.
- Không thêm dependency mới khi chưa nêu lý do trong PR.
- Không sửa `docs/design-system/DESIGN.md` mà không báo người phụ trách design.
