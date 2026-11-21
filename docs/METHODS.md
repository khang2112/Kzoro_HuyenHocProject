# Phương pháp an lá số Kzoro

## Đầu vào và quy ước

- Năm âm, tháng âm, ngày âm, giờ theo 12 Địa Chi, giới tính truyền thống và năm xem hạn.
- Dương lịch được chuyển sang Âm lịch GMT+7 bằng thuật toán thiên văn lịch Việt (mặt trăng mới và kinh độ Mặt Trời), không dùng bảng dữ liệu hệ thống.
- Giờ Tý là 23:00–00:59; giờ Sửu 01:00–02:59, v.v. **Quy ước này khác bảng giờ thay đổi theo tháng ở trang PDF 6** của tài liệu bạn cung cấp.
- Tháng nhuận được giữ nguyên số tháng để an sao trong phiên bản này; thực tế các trường phái có hướng tiếp cận khác, xin đối chiếu chuyên môn trước khi áp dụng.

## Quy tắc nền

1. Cung Mệnh = Dần + (tháng âm − 1) − giờ Địa Chi (mod 12); Cung Thân = Dần + (tháng âm − 1) + giờ.
2. Can của 12 cung tính từ can tháng Giêng theo Can năm. Dùng bài nạp âm Lục Giáp để tìm Cục: Thủy 2, Mộc 3, Kim 4, Thổ 5, Hỏa 6.
3. An sao Tử Vi từ Cục (C) và ngày âm (D): Q = ceil(D/C), R = Q*C − D. Đi thuận Q−1 cung từ Dần, rồi tiến R khi R chẵn, lùi R khi R lẻ. Ví dụ D=12, C=3 → Tử Vi tại Tỵ.
4. 6 sao chòm Tử Vi có độ lệch `[0, -1, -3, -4, -5, -8]`; 8 sao chòm Thiên Phủ `[0, +1, +2, +3, +4, +5, +6, +10]` tính từ Thiên Phủ = (4 − vị trí Tử Vi) mod 12. Hai nhóm tổng 14 sao.
5. Các nhóm sao phụ an từ năm (Can/Chi), tháng, ngày, giờ hoặc vị trí sao đã an. Đã triển khai: Lộc Tồn, Kình/Đà, Khôi/Việt, Văn Xương/Văn Khúc, Tả/Hữu, Địa Không/Địa Kiếp, Hỏa/Linh, Hồng Loan/Thiên Hỷ, Thiên Mã, Đào Hoa, Hoa Cái, một số sao khác; Tứ Hóa và các vòng Tràng Sinh/Bác Sĩ/Thái Tuế; Tuần/Triệt.
6. Đại hạn bắt đầu tại Mệnh bằng số Cục, mỗi cung cộng thêm 10 tuổi; dương nam/âm nữ đi thuận, âm nam/dương nữ đi nghịch. Tuổi mụ = năm xem − năm âm sinh + 1.
7. Tiểu hạn khởi tại Thìn đối với nhóm Dần/Ngọ/Tuất; Tuất với Thân/Tý/Thìn; Mùi với Tỵ/Dậu/Sửu; Sửu với Hợi/Mão/Mùi; nam thuận, nữ nghịch theo tài liệu gửi.

## Ví dụ kiểm thử đối chiếu với PDF

Tài liệu `58_TU_VI_THUC_HANH.pdf`:
- Trang PDF 10: ví dụ **Kỷ Mùi, tháng 5, ngày 12, giờ Dần** → **Mệnh tại Thìn**.
- Trang PDF 11: người đó thuộc **Mộc Tam Cục**.
- Trang PDF 12: Mộc Tam Cục sinh ngày 12 → **sao Tử Vi tại Tỵ**, Thiên Cơ tại Thìn.
- Trang PDF 22–23: nguyên tắc tính Đại hạn và Tiểu hạn theo Cục, tuổi, giới tính.

Kzoro có test tự động tái hiện ba kết quả trên, cùng một số kiểm thử chuyển đổi Dương–Âm và tính số sao.

## Giới hạn chưa có

- Chưa an tất cả sao trên mọi trường phái; chưa đủ “hơn 100 sao lưu” của lá số phái mở rộng.
- Chưa xử lý khác biệt giờ Tý qua ngày, giờ chân thái dương và điều chỉnh kinh độ địa phương.
- Chưa lập các bảng chính xác miếu/vượng/đắc/hãm cho mọi chính tinh theo từng trường phái.
- Chưa có luận giải tự động dựa trên đồng cung, tam hợp, xung chiếu, tứ hóa tác động hoặc đại/tiểu hạn phức tạp.
- Năm xem hạn trong biểu diễn đơn giản chưa bao gồm lưu Thái Tuế, lưu Tứ Hóa hoặc sao theo từng năm/tháng.

**Do đó tránh dùng tên “lá số luận giải đầy đủ 100%”.** Nên gọi “Lá số Tử Vi thực hành nâng cao, an 14 chính tinh + các nhóm phụ tinh và hạn”.

## Nâng cấp phiên bản Owner Studio (2026-11-21)

### Độ sáng chính tinh

Đã thêm bảng **Miếu (M), Vượng (V), Đắc (Đ), Bình (B), Hãm (H)** theo phần “Chư tinh thể tính cách” trong file `58_TU_VI_THUC_HANH.pdf`, khoảng trang PDF 24–52. Các sao được khai báo rõ các cung ở những nhóm này (ví dụ Tử Vi, Thiên Cơ, Thái Dương, Thiên Đồng, Liêm Trinh, Thiên Phủ, Thái Âm, Tham Lang, Cự Môn, Thiên Tướng, Thiên Lương, Thất Sát, Phá Quân) được gắn nhãn theo tài liệu. Riêng Vũ Khúc sử dụng các cung miếu và một số vị trí có mô tả tích cực rõ; **không tự đoán các vị trí thiếu**. Các trường phái có thể xếp loại khác nhau.

### Sao gốc được bổ sung

Bổ sung Thiên Quan, Thiên Phúc, Thiên Tài, Thiên Thọ, Phá Toái, Kiếp Sát, Lưu Tù, Văn Tinh Lưu Niên và Đẩu Quân, dựa vào nguyên tắc an sao được trình bày ở phần I (khoảng trang PDF 17–21).

### Sao lưu theo năm xem

Khi người dùng đổi năm xem, engine tính thêm nhóm riêng tên **year** gồm Lưu Thái Tuế (Chi năm xem), Lưu Lộc Tồn, Lưu Kình Dương, Lưu Đà La (Can năm xem), Lưu Thiên Mã (tam hợp Chi năm xem) và bốn sao Lưu Hóa (Can năm xem theo bảng Tứ Hóa). Không gộp lẫn các sao lưu năm vào sao gốc. Đây là những quy tắc lưu niên thông dụng được mở rộng thêm để thực hành; **không đồng nghĩa với hệ thống lưu niên, lưu nguyệt và lưu nhật hoàn chỉnh**.

### Luận giải có điều kiện và chỉnh sửa

Phần đọc cung hiển thị tam hợp, xung chiếu, chính tinh và độ sáng, nạp âm Mệnh – Cục. Các gợi ý theo điều kiện đơn giản chỉ là tầng giải thích căn bản, ví dụ các sao trợ lực đi với Tử Vi, Tuần/Triệt, Tứ Hóa, Không/Kiếp. Chủ website có thể thay thế ý nghĩa của từng cung, sao, tổ hợp cung–sao thông qua cơ sở dữ liệu CMS. Các nội dung do chủ web chỉnh là **biên tập riêng**, không được nhầm với nguyên văn tài liệu.

### Những phần tiếp tục cần thẩm định trước khi gọi là “toàn diện”

- Sao lưu theo tháng/ngày, hạn kết hợp, phức hợp hóa khí theo từng trường phái.
- Độ sáng/miếu–hãm mọi phụ tinh, cân nhắc tác động đồng cung/tam hợp theo các hệ thống cách cục.
- Giờ chân thái dương theo kinh độ, cách xử lý giờ Tý qua ngày và tháng nhuận giữa các dòng truyền.
- Hệ thống thẩm định đầu ra nhiều trường hợp với chuyên gia Tử Vi thay vì chỉ ví dụ đơn lẻ trong sách.
