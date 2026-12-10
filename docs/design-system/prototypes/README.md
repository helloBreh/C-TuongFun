# Ảnh tham khảo giao diện

Thư mục chứa ảnh tham khảo / prototype giao diện. Nguồn token màu, font, khoảng cách vẫn là `../DESIGN.md`.

## ⚠️ Ảnh chụp từ web khác chỉ để ở máy, không commit

Repo là **public**. Ảnh chụp từ trang khác (ví dụ Xiangqi.one) có logo và hình vẽ thuộc bản quyền của họ, nên:

- Ảnh `ref-*` đã được `.gitignore` bỏ qua. Mỗi người tự giữ bản của mình ở máy.
- Chỉ dùng để **tham khảo bố cục và ý tưởng**. Không copy logo, hình quân, texture bàn cờ hay đặt tên giống họ.
- Ảnh do nhóm tự thiết kế thì commit bình thường (không đặt tên bắt đầu bằng `ref-`).

## Quy ước đặt tên

- Ảnh tham khảo bên ngoài: `ref-<chu-de>.jpg`, ví dụ `ref-board-walnut.jpg`, `ref-pieces-modern-icons.jpg`
- Prototype của nhóm: `<man-hinh>-<desktop|mobile>[-light|-dark].png`, ví dụ `play-vs-bot-desktop-light.png`

## Danh sách ảnh tham khảo (Xiangqi.one, chỉ ở máy)

| File | Nội dung |
|---|---|
| `ref-play-board-1..3.jpg` | Màn hình chơi: bàn cờ, tọa độ 1–9, mũi tên nước đi, highlight ô vừa đi |
| `ref-board-*.jpg` | Các theme bàn cờ: gỗ óc chó, giấy xanh, xà cừ, sóng tranh khắc, gỗ sơn mài |
| `ref-pieces-*.jpg` | Các bộ quân: chữ Hán (cổ điển, hổ phách đảo), biểu tượng (hiện đại, hổ phách) |

## Prototype của nhóm

Nguồn: `team-v1.html` (mở qua server tĩnh, đổi `?view=play|boards|pieces|mobile`, thêm `&dark=1` cho chế độ tối). Chỉ dùng token trong `DESIGN.md`; sông ghi 楚河 漢界, không có logo bên ngoài.

| Ảnh | Nội dung |
|---|---|
| `play-vs-bot-desktop-light.png` | Màn hình chơi với máy 1280px: bàn cờ, đồng hồ, lịch sử nước đi, trợ lý AI |
| `play-vs-bot-desktop-dark.png` | Như trên, chế độ tối |
| `play-vs-bot-desktop-icons.png` | Như trên, dùng bộ quân "Hổ phách · biểu tượng" |
| `play-vs-bot-mobile-light.png` | Bản 375px, chat là nút nổi góc dưới phải |
| `theme-boards.png` | 6 theme bàn theo kiểu ảnh mẫu: **Giấy kem (mặc định)**, Gỗ óc chó (lát chéo), Giấy lục (viền nỉ), Cẩm thạch (vân đá mảnh), Sóng xanh (sóng mảng ở 4 góc — giữ kiểu đầu tiên, vì bản dựng sóng khắc bằng SVG chưa đạt so với mẫu), Gỗ sáng (vân + mắt gỗ). Sông để trống như mẫu. Góc bàn và khung lưới luôn bo tròn (không vẽ đường lưới ngoài cùng để tránh góc nhọn). Texture tự dựng bằng SVG |
| `theme-boards-wave-new.png` | **Chờ chọn:** Sóng xanh bản mới (`?wave=new`) — sóng ghép từ hình lưỡi liềm, ngọn chữ C có móng bọt, mây chữ S ở 4 cạnh. Mặc định vẫn là kiểu cũ nhất |
| `theme-pieces.png` | 6 bộ quân theo ảnh mẫu `ref-pieces-*`: **Đỏ – Lục (mặc định)**, Cổ điển (viền hoa văn chữ hồi, quân dùng hình biểu tượng), Cam cổ điển (cùng viền hoa văn chữ hồi với Cổ điển, mặt cam/đen, chỉ một viền hoa văn, quân dùng hình biểu tượng), Hổ phách, Hổ phách · biểu tượng, Hiện đại · biểu tượng. Chữ quân dùng font Khải `LXGW WenKai TC` |

Bộ quân mặc định **Đỏ – Lục**: quân Đỏ nền đỏ nâu, quân Đen nền xanh lục, chữ kem, viền gỗ. Bộ này dùng **token đề xuất** chưa có trong `DESIGN.md`: `piece-red-fill` #9C3A1E, `piece-red-fill-hi` #BC552D, `piece-green-fill` #22463A, `piece-green-fill-hi` #35614F, `piece-rim` #E2B57A, `piece-rim-dark` #A06A34, `piece-ink-light` #F6EAC9.

Bàn mặc định **Giấy kem** (nền kem, kẻ mực `secondary`, viền đỏ cam) cũng dùng token đề xuất: `board-paper` #F4F5EF, `board-frame` #D9774F. Cả hai chế độ sáng và tối đều dùng bàn này. Cần người phụ trách design duyệt rồi mới thêm vào `DESIGN.md`.

Bộ biểu tượng dùng 7 icon do nhóm tự vẽ tay theo dáng và tỷ lệ của ảnh mẫu (đo mốc trên lưới 0–100, không đồ lại nét) (SVG `<symbol id="ico-*">` trong `team-v1.html`). Hai bên cùng icon, phân biệt bằng mặt quân sáng (cam) / tối (than) — chênh độ sáng lớn nên người mù màu vẫn phân biệt được. Mỗi quân có `<title>` ghi tên (ví dụ "Mã Đỏ") cho trình đọc màn hình.

Màu các bộ quân mới là token đề xuất `--pc-*` trong `:root` của `team-v1.html` (cam phẳng #DA7757, than #383530, hổ phách #C7694F…).

Màu của 5 theme bàn mới (ngoài Giấy kem) cũng là đề xuất, nằm trong `BOARD_THEMES` của `team-v1.html`.

Bố cục bàn chơi theo `ref-play-board-*`: lề trong 0,5 ô (quân ở mép chạm cạnh bàn), góc vuông, khung đỏ cam cách lưới 0,12 ô, tọa độ nằm ngoài bàn, không vẽ hoa thị, chữ 楚河 漢界 mờ như hình chìm, cùng font Khải `LXGW WenKai TC` với chữ quân.

Ký hiệu trên bàn: đĩa be (vàng đồng 24%) = ô vừa rời đi, quầng be quanh viền = quân vừa đi, mũi tên đỏ cam = gợi ý nước đi. Trạng thái chọn quân xem bằng `?state=select`: viền vàng = quân đang chọn, chấm xanh = nước đi hợp lệ, vòng xanh = quân ăn được.
