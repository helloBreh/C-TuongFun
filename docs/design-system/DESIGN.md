---
name: C-TuongFun
description: Web chơi Cờ Tướng — ấm áp như bàn cờ gỗ, hiện đại và gọn gàng
colors:
  primary: "#B3261E"        # đỏ son — hành động chính, quân Đỏ
  on-primary: "#FFFFFF"
  secondary: "#1F2A2E"      # mực đen — quân Đen, chữ nhấn
  on-secondary: "#FFFFFF"
  accent: "#C9A227"         # vàng đồng — nước đi cuối, huy hiệu, highlight
  surface: "#FAF6EE"        # giấy dó — nền trang
  surface-alt: "#F1E8D6"    # thẻ, panel
  on-surface: "#2B2620"
  muted: "#6E655A"
  border: "#DDD0B8"
  board: "#E8C88E"          # gỗ bàn cờ
  board-line: "#5A3E1B"
  piece-face: "#FFF8E7"
  piece-red: "#B3261E"
  piece-black: "#1F2A2E"
  hint: "#2E7D32"           # chấm nước đi hợp lệ
  check: "#E53935"          # Tướng bị chiếu
  success: "#2E7D32"
  warning: "#B26A00"
  error: "#B3261E"
  dark-surface: "#17140F"
  dark-surface-alt: "#231F18"
  dark-on-surface: "#EFE6D6"
  dark-border: "#3A3328"
  dark-board: "#8A6A3A"
  dark-board-line: "#2A1C0B"
typography:
  display:
    fontFamily: "Noto Serif"
    fontSize: 40px
    fontWeight: 700
    lineHeight: 1.2
  headline:
    fontFamily: "Noto Serif"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 1.3
  title:
    fontFamily: "Be Vietnam Pro"
    fontSize: 20px
    fontWeight: 600
    lineHeight: 1.4
  body:
    fontFamily: "Be Vietnam Pro"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.6
  label:
    fontFamily: "Be Vietnam Pro"
    fontSize: 14px
    fontWeight: 500
    lineHeight: 1.4
  piece:
    fontFamily: "Noto Serif SC"
    fontWeight: 700
rounded:
  sm: 6px
  md: 10px
  lg: 16px
  full: 9999px
spacing:
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 40px
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.md}"
    padding: "12px 20px"
  button-secondary:
    backgroundColor: "{colors.surface-alt}"
    textColor: "{colors.on-surface}"
    rounded: "{rounded.md}"
    padding: "12px 20px"
  card:
    backgroundColor: "{colors.surface-alt}"
    rounded: "{rounded.lg}"
    padding: "{spacing.lg}"
  piece:
    backgroundColor: "{colors.piece-face}"
    rounded: "{rounded.full}"
  chat-bubble-user:
    backgroundColor: "{colors.secondary}"
    textColor: "{colors.on-secondary}"
    rounded: "{rounded.lg}"
  chat-bubble-bot:
    backgroundColor: "{colors.surface-alt}"
    textColor: "{colors.on-surface}"
    rounded: "{rounded.lg}"
---

# C-TuongFun Design System

## Overview

Cảm giác của một bàn cờ gỗ đặt trên giấy dó: màu ấm, chữ Hán trên quân cờ là điểm nhấn, còn lại tối giản để người chơi tập trung vào bàn cờ. Đối tượng: người Việt mọi lứa tuổi, nhiều người chơi trên điện thoại — chữ to, vùng chạm lớn, ít trang trí.

Bàn cờ luôn là nhân vật chính của màn hình chơi; panel phụ (lịch sử nước đi, chat, đồng hồ) nằm bên phải trên desktop và xếp bên dưới trên mobile.

## Colors

- **Đỏ son (primary)** dùng cho nút hành động chính và quân Đỏ. Không dùng đỏ cho trang trí để khỏi lẫn với quân.
- **Mực đen (secondary)** cho quân Đen và chữ nhấn.
- **Vàng đồng (accent)** chỉ để đánh dấu: nước đi cuối, thành tích, mục đang chọn.
- Nền **giấy dó** và **gỗ** tạo không khí truyền thống; chế độ tối dùng các token `dark-*`.
- `hint` (chấm xanh) cho nước đi hợp lệ, `check` (viền đỏ nhấp nháy nhẹ) cho Tướng bị chiếu.

## Typography

- Tiêu đề: **Noto Serif** — có chân, gợi nét truyền thống.
- Nội dung, nút, form: **Be Vietnam Pro** — hiển thị dấu tiếng Việt tốt.
- Chữ trên quân cờ: **Noto Serif SC**, đậm, cỡ ≈ 55% đường kính quân.

## Elevation

Gần như phẳng. Chỉ quân cờ và panel nổi dùng bóng nhẹ (`0 2px 4px rgba(0,0,0,.2)`). Quân đang được chọn nhấc lên (bóng đậm hơn + scale 1.05).

## Components

- **Bàn cờ:** nền `board`, đường kẻ `board-line` 1.5px, chữ "楚河 漢界" ở sông, dấu hoa thị tại vị trí Pháo và Tốt.
- **Quân cờ:** hình tròn `piece-face`, viền đôi cùng màu chữ (đỏ hoặc đen).
- **Nút:** primary cho 1 hành động chính mỗi màn hình; secondary cho phần còn lại.
- **Khung chat:** nút tròn nổi góc dưới phải trên mobile; bong bóng người dùng màu `secondary`, bot màu `surface-alt`; có chỉ báo "đang trả lời…".

## Do's and Don'ts

- ✅ Mỗi màn hình chỉ một nút primary.
- ✅ Luôn có trạng thái focus rõ ràng cho bàn phím.
- ✅ Kiểm tra mọi màn hình ở 375px và 1280px, sáng và tối.
- ❌ Không dùng gradient hoặc hoa văn sặc sỡ cạnh tranh với bàn cờ.
- ❌ Không phân biệt Đỏ/Đen chỉ bằng màu — chữ Hán khác nhau giữa hai bên phải luôn hiển thị.
- ❌ Không dùng mã màu ngoài danh sách token.
