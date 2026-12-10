# `src/components/` — Giao diện Cờ Tướng Úp (Material 3 Expressive 60fps)

Toàn bộ giao diện sử dụng hệ thống 5 cấp Surface Container, màu tonal M3 Expressive, Ink Ripple và đường cong spring GPU từ `src/app/globals.css`, `tailwind.config.ts` và `src/styles/themes.ts`; văn bản tiếng Việt tập trung tại `src/i18n/vi.ts`.

## Kiến trúc thích ứng 5 Window Size Classes (Full-Viewport `100dvh`)

- **Compact (`< 600px`):** Màn hình đơn tập trung bàn cờ + Bottom Navigation Bar.
- **Medium (`600–839px`):** Leading Navigation Rail `84px` + Modal Expressive Drawer trượt GPU + Animated Sheet.
- **Expanded (`840–1199px`) & Large (`1200–1599px`):** Khóa `100dvh` cân đối tuyệt đối; Primary Focus Pane (`1fr`) + Supporting Pane (`360px`/`412px`) có Tab trượt spring `Trận đấu ↔ Trợ lý AI` + chế độ Tập trung (Zen Mode).
- **Extra-Large (`≥ 1600px`):** Expanded Rail `220px` + 3-Pane song song (Hero Board + Match Inspector `356px` + Dedicated AI Assistant `376px`).

## Thành phần chính

- `M3Button.tsx` & `SegmentedPillGroup.tsx`: Hệ thống nút bấm chuẩn Material 3 Expressive (Ink Ripple từ tọa độ chạm + State Layer + Spring Morph), Connected Button Group có viên thuốc trượt GPU và `M3Switch`.
- `Board.tsx` & `Piece.tsx`: Lớp quân cờ bền vững theo `piece.id` trượt mượt bằng `translate3d`, `FlippingPiece` lật 3D 2 mặt thực thụ cho Quân Úp kèm vầng sáng vàng, sóng xung kích ăn quân, bóng đổ SVG siêu nhẹ.
- `XiangqiGame.tsx`: Tích hợp AI Web Worker không làm đơ UI, âm thanh Web Audio API, Split Button `Ván mới ▾`, Zen Mode, Victory Celebration Overlay và Xem lại biên bản.
- `AdaptiveNavigation.tsx`, `ExpressiveShapes.tsx`, `HiddenPoolTracker.tsx`, `MoveHistory.tsx`, `CapturedTray.tsx`, `ChatPanel.tsx`, `ThemeSelectorModal.tsx`, `RulesModal.tsx`.
