# Nguồn tham khảo & giới hạn quyền sử dụng

1. **Tử Vi thực hành** — PDF người dùng cung cấp, nhan đề “Tủ sách Tử Vi Lý Số / Tử Vi thực hành”. Tham chiếu lập địa bàn 12 cung, Can Chi, Nạp Âm, Mệnh, Thân, Cục, an sao (PDF trang 6–23), đặc tính chính tinh và phân hạng miếu/vượng/đắc/bình/hãm (phần II), luận giải các cung và hạn (phần III). Các phương pháp có thể khác nhau giữa trường phái; xem `METHODS.md`.
2. **An 14 chính tinh** — thêm ví dụ và giải thích công thức: https://tu-vi-hoc.vercel.app/learn/an-14-chinh-tinh
3. **Cách an sao bằng tay** — so sánh cách tính và các vấn đề về tháng nhuận: https://tuvixemtuong.net/hoc-tu-vi/cach-an-sao
4. **Lịch Việt / thuật toán thiên văn** — Hồ Ngọc Đức: https://www.informatik.uni-leipzig.de/~duc/amlich/
5. **Tarot Rider–Waite–Smith (RWS)** — bộ bài gốc do Pamela Colman Smith minh họa (1909), 78 lá. Dự án tham khảo nguồn ảnh JPEG công khai tại https://github.com/mixvlad/TarotCards. Khi trực tuyến, trình duyệt ưu tiên URL trong `tarot/rider-waite/720px/`. Script `scripts/download_cards.py --all` dùng đường dẫn `tarot/rider-waite/full/` để tải đủ 78 ảnh sắc nét vào `assets/cards/` trên máy tính có Internet. Tham khảo ghi chú nguồn và quyền của nhà cung cấp: https://github.com/mixvlad/TarotCards/blob/main/SOURCES.md
6. **Wikimedia Commons** — tuyển tập và ảnh tham khảo: https://commons.wikimedia.org/wiki/Category:Rider-Waite-Smith_tarot_deck_(TaionWC)

## Lưu ý về ảnh và đóng gói

- 22 ảnh `.webp` trong ZIP là ảnh dự phòng được cắt từ **ảnh ghép 447×447 pixel** do người dùng cung cấp. Vì vậy các tệp này **không thể sắc nét như scan gốc**.
- Ảnh JPEG 720px được ưu tiên tự động khi **có Internet**. 56 lá Minor Arcana không có ảnh offline trong ZIP mặc định.
- Muốn dùng **đủ bộ 78 ảnh chất lượng cao khi offline**: chạy `python scripts/download_cards.py --all` trên máy có Internet, sau đó kiểm tra thư mục `assets/cards/` có 78 ảnh `.jpg`. Có thể phải cập nhật URL khi repo thay đổi.
- Hình gốc năm 1909 được xem là thuộc phạm vi công cộng tại nhiều khu vực pháp lý. Tuy nhiên bản scan/hiệu chỉnh màu, thương hiệu, quyền tác giả ở từng nước, và quyền thương mại cần được xác minh trước khi xuất bản công khai hoặc thu phí. Kzoro không liên kết với bên phát hành Rider–Waite.
