# Bài 5 · Một người tự chạy cả hai vai

Bạn đang thử tình huống **Lan nhận được một tin tự xưng là Minh, còn Minh thật phủ nhận đã gửi tin**. Bài đạt khi Lan đọc được lời phủ nhận, Minh chỉ thấy phần Lan chia sẻ và cả hai vẫn xem được phiếu cũ sau khi Lan sửa số tiền.

## Mở đúng hai cửa sổ

1. Trên máy đã chuẩn bị demo, mở file `backend/data/tai-khoan-demo-7ebe21.txt` bằng VS Code để lấy mật khẩu. File này chỉ có trên máy tạo demo. Hai tài khoản đã được tạo trong SQLite local. Nếu đổi máy hoặc dùng DB khác, cần tạo cặp tài khoản riêng cho DB đó.
2. Mở **Chrome ẩn danh** cho Lan và **Edge InPrivate** cho Minh. Mỗi bên mở [trang Người thân](http://127.0.0.1:5051/family). Hai tab trong cùng một cửa sổ chia sẻ cookie nên rất dễ thao tác nhầm vai. Đăng nhập từ hai phiên mới cũng giúp hồ sơ khách bạn tạo trước đây giữ nguyên chủ.
3. Ở Chrome, nhập `lan.demo.7ebe21`. Ở Edge, nhập `minh.demo.7ebe21`. Điền mật khẩu tương ứng và bấm **Đăng nhập**. Kiểm tra tên cạnh nút **Đăng xuất** ở cả hai cửa sổ. Lần đầu, hai bên đều thấy **Chưa có phiếu trong tài khoản này**.
4. Nếu sau này mở link thấy trình duyệt báo mất kết nối, tại thư mục MoMo chạy `python backend/app.py` trong terminal và giữ terminal mở. Khi đó mở `http://127.0.0.1:5050/family` ở **cả hai** cửa sổ. Máy chủ này dùng cùng file SQLite mặc định và đủ cho toàn bộ bài bên dưới. Muốn thử Gemini, dùng `python backend/start_gemini.py` và địa chỉ terminal của nó.

## Chạy kịch bản

| Bước | Bạn bấm gì? | Nhìn đâu để biết đạt? |
|---|---|---|
| 1 · Lan tạo hồ sơ | Trong Chrome mở [màn Lan](http://127.0.0.1:5051/static/lan.html). Dán “Chị Lan ơi, em Minh đây. Chị chuyển giúp em 20 triệu nhé.” Bấm **Lưu bản nháp**. | Hiện **Đã lưu bản nháp** và mục **Sửa chi tiết · phiên bản 1**. Mở **Chi tiết kỹ thuật** để thấy POST 201. Thanh địa chỉ có `?case=…`. Giữ lại URL này. Đây là bản nhập tay. |
| 2 · Lan ghi chi tiết | Mở **Sửa chi tiết · phiên bản 1**, điền **Người tự xưng** = Minh, **Hành động được yêu cầu** = Chuyển tiền, **Số tiền (VND)** = `20000000`. Bấm **Lưu chi tiết đã sửa**, rồi F5. | Thấy **phiên bản 2**, số tiền vẫn là 20000000. POST đã tạo hồ sơ, PATCH đã ghi chi tiết, F5 thực hiện GET đọc lại từ SQLite. |
| 3 · Lan mời Minh | Bấm **Hỏi người thân**. Ở **Tên tài khoản người thân**, nhập `minh.demo.7ebe21`, bấm **Tạo mã mời**. Sao chép mã vừa hiện trước khi tải lại. | Mã mời xuất hiện ngay dưới nút. Với hai người thật, chuyển mã qua kênh hai người đã biết. Trong bài này bạn tự chuyển mã từ Chrome sang Edge. |
| 4 · Minh nhận lời | Trong Edge, dán mã vào **Mã nhận qua kênh quen thuộc** rồi bấm **Nhận lời mời**. | Minh thấy liên kết với Lan ở trạng thái `ACCEPTED`. |
| 5 · Hai bên xác nhận | Lan bấm **Tải lại trạng thái liên kết**, rồi **Tôi đã đối chiếu đúng người qua kênh quen thuộc**. Minh tải lại và bấm cùng nút. Lan tải lại lần nữa. | Sau xác nhận đầu vẫn là `ACCEPTED`. Sau xác nhận thứ hai cả hai thấy `ACTIVE`. Bạn đang đóng vai hai người đã nhận ra nhau qua kênh quen thuộc. |
| 6 · Lan gửi phần cần hỏi | Trong **Xem trước phiếu · hồ sơ bản 2**, chọn tài khoản Minh. Tick **Người nhận chính là người được tin nhắn nhắc đến**. Chỉ tick **Hành động** và **Số tiền (VND)**. Để trống trích đoạn. Bấm **Gửi phiếu xác minh**. | Ở **Phiếu đã gửi và nhận**, Lan thấy phiếu bản 2, trạng thái `PENDING`. |
| 7 · Minh trả lời | Minh bấm **Tải lại hộp phiếu**. Đọc phiếu rồi chọn **Tôi không đưa ra yêu cầu này**, bấm **Ghi phản hồi**. | Trước khi trả lời, phiếu chỉ có hai chi tiết đã chọn. Sau khi trả lời hiện `RESPONDED` và lời phủ nhận. Nội dung tin gốc và trường **Người tự xưng** không nằm trong phiếu đó. |
| 8 · Lan đọc kết quả | Lan bấm **Tải lại hộp phiếu**. | Cùng một phiếu hiện đúng tên Minh, lời **Tôi không đưa ra yêu cầu này**, thời điểm và số tiền 20000000. Đây là điểm dừng tốt để trình diễn. |
| 9 · Lan thử sửa bằng chứng | Lan mở lại URL hồ sơ đã giữ ở bước 1, mở **Sửa chi tiết · phiên bản 2**, sửa số tiền thành `2000000`, bấm **Lưu chi tiết đã sửa**. Mở lại **Hỏi người thân**. | Hồ sơ là **bản 3**. Phiếu cũ là **bản 2**, hiện `SUPERSEDED`, vẫn ghi **20000000** và giữ lời phủ nhận của Minh. Nếu thấy phiếu cũ đổi thành 2000000 thì ghi nhận lỗi. |

**Thử quyền riêng tư.** Dán URL hồ sơ của Lan từ bước 1 vào một tab bên Edge của Minh. Minh phải bị từ chối đọc hồ sơ gốc. Quay lại hộp phiếu, Minh vẫn xem được hai chi tiết đã chia sẻ. Nếu Minh thấy toàn văn tin gốc qua URL riêng của Lan thì ca này trượt.

**Chạy lần hai.** Giữ liên kết đang `ACTIVE`. Lan mở trang gốc `/`, tạo hồ sơ mới và làm bước 1, 2, 6–9. Mở **Hỏi người thân** từ hồ sơ vừa tạo. Nếu phiếu cũ đã hết 30 phút và hiện `EXPIRED`, gửi một phiếu mới để thử phản hồi. Nếu thiếu lựa chọn phủ nhận, kiểm tra ô **Người nhận chính là người được tin nhắn nhắc đến** khi tạo phiếu mới.

**Thử riêng Gemini.** Trên server được mở bằng `start_gemini.py`, Lan mở trang gốc, dán cùng tin mẫu và bấm **Phân tích tin nhắn**. Khi thành công, kiểm tra POST 201, câu gợi ý và trường `analysis` trong **Chi tiết kỹ thuật**. F5 phải đọc được cùng ID. Nếu gặp 429 hoặc 503, ghi mã lỗi cho ca Gemini. Kịch bản nhập tay ở trên vẫn chạy riêng.

## Đọc code theo đúng thứ tự bấm

| Khi bấm | Theo đường này trong VS Code |
|---|---|
| Lưu rồi F5 | `backend/static/lan.js` xử lý gửi form → `backend/app.py` hàm `create_case` INSERT vào `cases` → hàm JS `display` hiển thị kết quả. Khi F5, JS `openPage` gọi API → Python `read_case` SELECT theo chủ hồ sơ và ID → `display`. |
| Lưu chi tiết | `backend/static/case-editor.js` gửi PATCH gồm phiên bản đang mở và phần thay đổi → `app.py` hàm `update_case` ghi bản mới vào `case_versions` → `showCaseEditor` cập nhật số phiên bản và lịch sử. |
| Gửi và trả lời | `backend/templates/family.html` gửi các ô Lan tick → `backend/family.py` hàm `send` INSERT bản chụp vào `verifications` → Minh gửi lựa chọn → `respond` UPDATE phiếu → trang tải lại → `page` và `view` đọc, tính hiệu lực rồi đưa kết quả về giao diện. |

**Bằng chứng kiểm thử.** Đã kiểm tra đăng nhập qua HTTP và hộp phiếu rỗng trên hai tài khoản của máy demo. Bốn ca tự động Family chạy trên DB tạm. Có thể chạy lại từ thư mục MoMo bằng `python -m unittest discover -s backend -p test_family.py -v`. Ở lần chuẩn bị này chưa gọi lại Gemini. [Bài Gemini và đường đi tới SQLite](02-Gemini-tu-nut-bam-den-SQLite.md)
