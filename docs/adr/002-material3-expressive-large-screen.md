# ADR-002: Nâng cấp giao diện theo Material 3 Expressive & Google Large Screen Adaptive Guidelines

- **Trạng thái:** Đã áp dụng
- **Ngày:** 2026-12-10

## Bối cảnh

Phiên bản v1 đã hoàn thiện luật Cờ Tướng Úp, 4 bộ quân/bàn cờ SVG theo ảnh tham chiếu, AI bot và Trợ lý Claude, nhưng bố cục mới chỉ dừng ở 2 cột cơ bản (`lg:grid-cols-[1fr_360px]`), dùng viền 1px phẳng, nút chữ nhật truyền thống và chưa tối ưu cho màn hình lớn (máy tính bảng, laptop, màn hình desktop siêu rộng).

## Quyết định thiết kế

1. **Áp dụng đúng 5 Window Size Classes của Google Material 3 (`tailwind.config.ts`):**
   - `Compact (< 600px)`: Bottom Navigation Bar 68px + màn hình đơn tập trung bàn cờ.
   - `Medium (600–839px)`: Leading Navigation Rail 84px + margin 24px + Primary Focus Pane.
   - `Expanded (840–1199px)`: Leading Rail + Canonical Supporting Pane Layout (`1fr` + spacer `24px` + Supporting Pane `360px`).
   - `Large (1200–1599px)`: Leading Rail (mở rộng được lên `224px`) + Supporting Pane rộng chuẩn `412px`.
   - `Extra-Large (≥ 1600px)`: Expanded Navigation Rail (`224px`) tự động mở + bố cục 3-Pane song song (Hero Board Focus Pane + Match Inspector `360px` + Dedicated AI Assistant `380px`).
   - Toàn bộ bố cục đa màn hình dùng **một thể hiện DOM duy nhất** qua CSS Grid nên giữ nguyên trạng thái chat/ván cờ khi thay đổi kích thước cửa sổ.

2. **Hệ thống 5 cấp Surface Container & Vibrant Tonal Roles (`src/app/globals.css`):**
   - Loại bỏ viền wireframe nặng nề; phân tách chiều sâu bằng 5 tầng surface (`surface-container-lowest` → `surface-container-highest`) kết hợp các cặp màu tương phản ấm lấy cảm hứng từ sơn mài đỏ đất (`primary`), ngọc bích (`secondary`) và vàng đồng (`tertiary`).
   - Áp dụng bo góc pane `28px` (`rounded-[28px]`) và thẻ con `22–24px`.

3. **Thành phần đặc trưng Material 3 Expressive:**
   - **Floating Expressive Toolbar** nổi ngay dưới bàn cờ cho thao tác 1 chạm (*Gợi ý*, *Đi lại*, *Xoay bàn*, *Giao diện*).
   - **Split Button (`Ván mới ▾`)** làm điểm nhấn hành động chính duy nhất kết hợp menu khởi tạo nhanh biến thể.
   - **Connected Button Groups** có hiệu ứng đổi hình khối (shape morph `rounded-full` khi chọn, `rounded-[10px]` ở cạnh tiếp giáp) thay thế hoàn toàn thẻ `<select>` thô.
   - **Scalloped Cookie 12 cánh** (`ExpressiveShapes.tsx`) dùng có tiết chế cho ấn triện ứng dụng, tiêu đề modal và `ExpressiveLoader` xoay biến hình.
   - **Spring Physics Motion:** Dùng đường cong đàn hồi (`--motion-spring-spatial-fast` / `default`) cho chuyển động không gian và easing mượt không rung (`--motion-effects`) cho màu/độ mờ, tôn trọng `prefers-reduced-motion`.

4. **Bổ sung công cụ chiến thuật `HiddenPoolTracker`:**
   - Tận dụng không gian Supporting Pane màn hình lớn để hiển thị thống kê công khai số lượng & tỷ lệ `%` quân úp còn lại (`getRemainingHiddenPool`).

## Hệ quả

- Giữ nguyên 100% 4 bộ bàn/quân cờ SVG từ ảnh tham chiếu và toàn bộ `data-testid` cho Playwright E2E.
- Tối ưu trải nghiệm từ điện thoại 375px, tablet ngang 1024px, laptop 1280px cho tới màn hình desktop ≥1600px mà không cuộn thừa hay lãng phí khoảng trắng.
