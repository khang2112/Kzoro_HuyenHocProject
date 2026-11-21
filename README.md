# Kzoro — Tử Vi, Tarot & Owner Studio

**Bản nâng cấp có máy chủ, tài khoản chủ website và cơ sở dữ liệu SQLite.** Giao diện premium dark mode. Khách truy cập có thể xem lá số, trải Tarot, học bài và gửi đóng góp. Chủ website quản trị bài viết, ý nghĩa lá bài và các luận giải Tử Vi qua tab **Studio**.

## 1. Khởi động để có đầy đủ tính năng (Windows / macOS / Linux)

Máy tính cần cài **Python 3.10+** và Internet để cài thư viện trong lần đầu.

```bash
cd Kzoro
python -m pip install -r requirements.txt
python server.py setup-admin
python server.py run
```

Trong bước `setup-admin`, nhập mật khẩu đủ mạnh (**từ 12 ký tự**) và xác nhận. Khi nhập mật khẩu, terminal không hiển thị ký tự — đây là bình thường.

Sau đó mở **http://127.0.0.1:8000** trong Chrome/Edge. Truy cập **Studio** từ thanh điều hướng, đăng nhập bằng tài khoản `owner` và mật khẩu do bạn tự tạo.

> Nếu dùng Windows và không nhận lệnh `python`, thử `py -m pip install -r requirements.txt`, `py server.py setup-admin`, `py server.py run`.

**Không có mật khẩu chủ website mặc định trong project.** Không có nút tự đăng ký làm admin. Để đổi/reset mật khẩu, chạy lại `python server.py setup-admin` trên máy chủ có quyền truy cập project; các phiên đăng nhập trước đó sẽ bị thu hồi.

### Cách dùng bản HTML thuần

Mở `index.html` trực tiếp vẫn xem được **Tử Vi, Tarot và học viện**. Tuy nhiên trang **Bài viết, đóng góp và Studio** cần máy chủ Python vì phải lưu dữ liệu và kiểm tra quyền truy cập. Không thể đăng bài thực sự chỉ bằng `localStorage` trên một file HTML chạy offline.

## 2. Quản trị trang web

Khi đăng nhập vào tab **Studio**:

1. **Bài viết**: Điền tiêu đề, mô tả, chủ đề và nội dung. Chọn **Nháp** để lưu riêng, hoặc **Xuất bản** để hiển thị tại tab **Bài viết**. Có thể sửa, ẩn bằng cách chuyển về nháp, hoặc xóa. Trong nội dung, hỗ trợ các cú pháp đơn giản: `# Tiêu đề`, `## Mục`, `### Tiểu mục`, `**in đậm**`, `- gạch đầu dòng`.
2. **Luận giải**: Chọn một trong các nhóm **Tarot**, **Cung Tử Vi**, **Sao Tử Vi**, **Tổ hợp Cung | Sao**. Chọn đúng đối tượng, nhập nội dung mới và lưu. Các bản chỉnh sửa được áp dụng khi người dùng xem lá tương ứng hoặc cung/sao tương ứng. Với tổ hợp, dùng dạng `Mệnh|Tử Vi` (tên cung rồi đến tên sao, nối bằng dấu `|`). Có thể xóa bản tùy chỉnh để trở về phần giải thích mặc định.
3. **Đóng góp**: Người đọc gửi cách luận giải dưới phần Tarot hoặc chi tiết 12 cung. Mọi đóng góp đều ở trạng thái **chờ duyệt**. Chỉ sau khi bạn nhấn **Duyệt**, nội dung mới xuất hiện trên trang công khai. Có thể từ chối hoặc thay đổi trạng thái duyệt.

### Bảo vệ quyền chủ web

- Tài khoản chủ được lưu vào SQLite dưới dạng **scrypt + salt** (không lưu mật khẩu thô).
- Cookie đăng nhập `HttpOnly`, `SameSite=Lax`, phiên có hạn; thao tác quản trị cần token CSRF.
- Các API thêm/sửa/xóa kiểm tra quyền phía máy chủ, không thể cấp quyền quản trị qua DevTools hay `localStorage`.
- Tần suất đăng nhập và gửi đóng góp được giới hạn cơ bản; đầu vào có giới hạn độ dài, không hiển thị HTML trực tiếp từ người đọc.
- Chạy local bằng `127.0.0.1` là chế độ phát triển. Nếu phát hành website công khai, **cần cấu hình HTTPS, reverse proxy, tên miền, sao lưu SQLite, giám sát và chống spam bổ sung**. Thiết lập biến môi trường `KZORO_HTTPS=1` khi phục vụ hoàn toàn qua HTTPS để bật cookie Secure.

CSDL được tạo tại `data/kzoro.sqlite3`, không có trong gói ZIP tải xuống. **Hãy sao lưu thư mục `data/`** khi chuyển máy hoặc triển khai website. Không tải file SQLite công khai lên GitHub. Khi cần, có thể đổi vị trí CSDL với `KZORO_DB_PATH`.

## 3. Tử Vi — thuật toán an sao và luận giải

Kzoro dùng dữ liệu âm lịch Việt Nam GMT+7, cho nhập Dương/Âm lịch, tính Mệnh, Thân, Cục, Ngũ Hành nạp âm, 14 chính tinh, phụ tinh, các vòng sao, Tuần/Triệt, Tứ Hóa và lưu niên. **Một ca kiểm thử cụ thể có 122 vị trí sao/dấu hạn**, gồm:

- 14 chính tinh, 55 phụ tinh, 24 vị trí ở vòng Thái Tuế/Bác Sĩ, 12 Tràng Sinh, 4 Tứ Hóa, 4 Tuần/Triệt và 9 sao lưu niên theo năm xem.
- Các chính tinh được gắn **Miếu/Vượng/Đắc/Bình/Hãm** khi bảng của tài liệu tham khảo có thể xác nhận; trường hợp không đủ thông tin để phân loại được để trống.
- Bảng 12 cung có lớp hiển thị **Sao lưu năm xem**, cung tam hợp, đối cung, quan hệ Ngũ Hành Mệnh–Cục, đại hạn theo thập niên và tiểu hạn theo năm xem.
- Luận giải cơ bản có các điều kiện đơn giản khi các sao cùng cung, Tứ Hóa, Không/Kiếp, Tuần/Triệt và sao lưu niên; chủ web có thể thêm nội dung luận giải cụ thể hơn qua Studio.

**Kiểm chứng theo PDF đã cung cấp:** Kỷ Mùi, tháng 5, ngày 12, giờ Dần → Mệnh Thìn, Mộc Tam Cục, sao Tử Vi Tỵ, Thiên Cơ Thìn.

**Giới hạn quan trọng:** Không thể coi một engine duy nhất là “đúng 100% mọi trường phái”. Bản này chưa bao phủ mọi sao lưu nguyệt/nhật, độ sáng của tất cả phụ tinh, các phép điều chỉnh giờ chân thái dương hoặc mọi trường hợp tháng nhuận. Xem `docs/METHODS.md` để biết phạm vi và quy ước. Đây là công cụ **lập và học lá số Tử Vi nâng cao** có thể kiểm tra, không phải dự báo chắc chắn tương lai.

## 4. Tarot — ảnh RWS rõ hơn

Bộ bài có **78 lá** Rider–Waite–Smith nguyên bản 1909, tiếng Anh, trải **1 / 3 lá**, xuôi/ngược và nhật ký trải bài. Khi có Internet, app **ưu tiên JPEG 720px sạch** thay vì ảnh cắt từ ảnh ghép đã tải lên; ảnh đó mờ do mỗi lá gốc trong collage rất nhỏ.

Để có ảnh thật nét và mở website khi không có Internet, trên **máy có Internet** chạy:

```bash
python scripts/download_cards.py --all
```

Lệnh sẽ tải **78 ảnh JPEG full-resolution** về `assets/cards/`, để website tự dùng các tệp này nếu không tải được ảnh trực tuyến. Đây là bước tùy chọn khi có mạng; gói ZIP hiện tại không thể đóng gói các ảnh full-res chưa tải được trong môi trường làm việc. Mã nguồn có sẵn URL nguồn và script tải ảnh. Nguồn ảnh: `docs/SOURCES.md`.

## 5. Cấu trúc project

```text
Kzoro/
├── index.html                 # Website: trang chủ, Tử Vi, Tarot, Học viện, Bài viết, Studio
├── server.py                  # FastAPI/SQLite: login, posts, overrides, moderation
├── requirements.txt          # Thư viện Python server
├── css/style.css              # UI premium dark + responsive
├── js/
│   ├── astro.js               # Phép lập lá số + chuyển Âm/Dương, độ sáng và sao lưu
│   ├── tarot-data.js          # 78 lá Smith–Waite
│   ├── academy.js             # 18 bài học
│   ├── app.js                 # Giao diện lá số, Tarot, bài học
│   └── content.js             # API Studio / bài viết / đóng góp
├── assets/                    # Favicon + ảnh tarot dự phòng
├── scripts/download_cards.py # Công cụ tải 78 ảnh RWS sắc nét
├── tests/
│   ├── test_astro.js
│   └── test_cms.py
├── docs/METHODS.md            # Quy tắc và giới hạn engine Tử Vi
└── docs/SOURCES.md            # Nguồn bộ hình, sách, bản quyền
```

## 6. Kiểm thử

```bash
node tests/test_astro.js
python -m pip install pytest httpx
python -m pytest -q tests/test_cms.py
```

Kiểm thử backend xác minh: không thể tự đăng bài khi chưa đăng nhập; bài nháp không công khai; token CSRF bắt buộc; chủ web sửa được luận giải; đóng góp phải được duyệt mới hiện. Kịch bản browser end-to-end cũng đã được kiểm tra trong môi trường thử nghiệm.

## 7. Bản quyền & minh bạch

Bộ hình Rider–Waite–Smith nguyên tác của Pamela Colman Smith (1909). Trạng thái quyền đối với **bản scan, phục chế và nhãn hiệu hiện đại** cần được kiểm tra trước khi kinh doanh hoặc quảng cáo dự án. Xem nguồn và đường dẫn chi tiết trong `docs/SOURCES.md`.

Đọc lá số và trải Tarot nên được xem như hoạt động học thuật/văn hóa và tự chiêm nghiệm, không thay thế tư vấn pháp lý, y tế, tâm lý hay tài chính.
#   K z o r o _ H u y e n H o c P r o j e c t  
 