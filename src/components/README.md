# `src/components/` — Giao diện Cờ Tướng Úp (Material 3 Expressive + Google Large Screen)

Toàn bộ giao diện sử dụng hệ thống 5 cấp Surface Container, màu tonal M3 Expressive và đường cong spring từ `src/app/globals.css`, `tailwind.config.ts` và `src/styles/themes.ts`; toàn bộ văn bản tiếng Việt từ `src/i18n/vi.ts`.

## Kiến trúc thích ứng 5 Window Size Classes (Google M3)

- **Compact (`< 600px`):** Single-pane + Bottom Navigation Bar cố định đáy.
- **Medium (`600px–839px`):** Leading Navigation Rail (`84px`) + Primary Board Focus Pane.
- **Expanded (`840px–1199px`):** Leading Navigation Rail + Supporting Pane (`360px`, khoảng cách `24px`).
- **Large (`1200px–1599px`):** Leading Navigation Rail (mở rộng được lên `224px`) + Supporting Pane (`412px`, khoảng cách `24px`).
- **Extra-Large (`≥ 1600px`):** Expanded Navigation Rail (`224px`) + 3-Pane Canonical Layout (Hero Board Focus Pane + Match Inspector `360px` + Dedicated AI Assistant `380px`).

## Thành phần

- `XiangqiGame.tsx`: Màn hình chính áp dụng Supporting Pane Scaffold, **Floating Expressive Toolbar**, **Expressive Split Button (`Ván mới ▾`)** và **Connected Button Groups**.
- `AdaptiveNavigation.tsx`: Navigation Bar (Compact) tự chuyển thành Navigation Rail / Expanded Rail (Medium → Extra-Large) kèm FAB `Ván mới`.
- `ExpressiveShapes.tsx`: Hình khối Scalloped Cookie 12 cánh, `ExpressiveLoader` xoay biến hình và bộ icon vector bo tròn.
- `Board.tsx`: Bàn cờ SVG 9×10 hỗ trợ 3 giao diện (*Gỗ sơn mài*, *Giấy dó cổ điển*, *Gỗ truyền thống*), co giãn tối ưu theo khung nhìn lớn.
- `Piece.tsx`: 4 bộ quân SVG (*Cổ điển Trung Quốc* viền Hồi văn, *Sơn mài hiện đại* 3D, *Ngọc bích gỗ viền* 3D, *Giấy dó mực son*) kèm thiết kế Quân Úp & lật 3D spring.
- `CapturedTray.tsx`: Thẻ trạng thái người chơi dạng capsule bo `22px` với avatar squircle và `ExpressiveLoader`.
- `HiddenPoolTracker.tsx`: Bảng xác suất quân úp chưa lộ thời gian thực (dùng `getRemainingHiddenPool`).
- `MoveHistory.tsx`, `ChatPanel.tsx`, `ThemeSelectorModal.tsx`, `RulesModal.tsx`: Các pane & dialog bo góc `24px–28px` chuẩn Material 3 Expressive.
