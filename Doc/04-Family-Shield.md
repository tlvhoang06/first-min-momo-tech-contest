# Bài 4 · Lan gửi một phiếu và Minh trả lời

**Mục tiêu:** Lan nhận tin tự xưng là Minh. Lan chọn những chi tiết muốn gửi; Minh đăng nhập tài khoản của mình, xem phiếu và trả lời “Tôi không đưa ra yêu cầu này”. Lan nhận được phản hồi gắn với đúng bản hồ sơ.

## Chạy trong VS Code

1. Nếu server cũ đang mở, nhấn Ctrl+C rồi chạy lại `python backend/start_gemini.py` để Flask nạp route và tạo bảng mới. Để thử Family bằng bản nháp có thể dùng `python backend/app.py`. Dùng cùng host/cổng cho cả hai cửa sổ.
2. **Lan — cửa sổ thường.** Mở lại hồ sơ có `?case=...` hoặc tạo hồ sơ thử. Bấm **Xem trước phiếu gửi người thân** và đăng ký tài khoản `lan` với mật khẩu riêng từ 8 ký tự. Nếu tên đã có, dùng nút đăng nhập. Các hồ sơ của phiên khách hiện tại được gắn vào tài khoản này.
3. **Minh — cửa sổ ẩn danh hoặc trình duyệt khác.** Mở đường dẫn `/family` trên cùng server, tạo tài khoản `minh`. Hai tab thường dùng chung cookie, nên cần hai phiên độc lập.
4. **Lan** nhập tên tài khoản `minh`, bấm **Tạo mã mời**. Chuyển mã qua kênh quen thuộc. **Minh** nhập mã và bấm **Nhận lời mời**. Sau khi đối chiếu qua số đã biết hoặc gặp trực tiếp, **mỗi bên** tải lại trạng thái và bấm **Tôi đã đối chiếu đúng người qua kênh quen thuộc**.
5. Khi link hiện **ACTIVE**, **Lan** tải lại trang xem trước của hồ sơ, chọn Minh, tick ô người nhận chính là người được nhắc đến, chọn chi tiết cần chia sẻ rồi bấm **Gửi phiếu xác minh**. Nếu trích dẫn, chép nguyên một đoạn trong tin nguồn. Phiếu cho phép để trống trường chưa rõ.
6. **Minh** tải lại hộp phiếu, chọn **Tôi không đưa ra yêu cầu này**, bấm **Ghi phản hồi**. **Lan** tải lại để thấy người trả lời, thời điểm, chi tiết đã gửi và lời phủ nhận. Trang kiểm tra thay đổi mỗi ba giây khi mở và nhắc làm mới nếu có phiếu mới.
7. **Thử ý nghĩa của version.** Lan quay về hồ sơ, đổi số tiền, lưu rồi mở lại Family. Phiếu cũ hiện `SUPERSEDED`; lời phủ nhận vẫn gắn với snapshot cũ. Để hỏi về số tiền mới, tạo phiếu mới.

## Lần theo một request

| Thao tác | Mở trong VS Code | Cách dữ liệu di chuyển |
|---|---|---|
| Tạo/liên kết tài khoản | `backend/family.py` · `login`, `link` | Mật khẩu lưu dưới dạng hash. POST tạo token mời gắn tài khoản nhận; hai POST xác nhận riêng chuyển link từ ACCEPTED sang ACTIVE. |
| Xem trước | `backend/templates/case_editor.html` · `showCaseEditor` → `backend/family.py` · `page`, `case_details` | Link mang case ID tới Flask; Flask đọc phiên bản hiện tại theo chủ hồ sơ và render form chọn trường. |
| Bấm gửi | `backend/templates/family.html` · `form.onsubmit` → `backend/family.py` · `send` | JS gửi POST /api/verifications; SQLite kiểm link, owner và version rồi INSERT snapshot. Thử lại cùng payload/key trả lại phiếu cũ. |
| Trả lời | `backend/family.py` · `respond` | Server đọc cookie, so recipient, phiên bản hiện tại, TTL và vai trong transaction rồi UPDATE đúng một kết quả. Trang tải lại sau HTTP 200. |
| Xem hiệu lực | `backend/family.py` · `ticket`, `view`, `inbox` → `family.html` · `refreshStatus` | SELECT kết hợp phiếu, trạng thái liên kết và version hồ sơ. Server trả hiệu lực và lời phản hồi lịch sử. Người khác biết ID vẫn nhận 404. |

**Hiểu bằng CRUD.** POST tạo phiếu lưu một bản chụp. POST phản hồi là một hành động nghiệp vụ; bên trong SQLite thực hiện UPDATE. GET chỉ đọc và tính hiệu lực theo giờ server. `RESPONDED` cho biết đã có lời trả lời. `DENIED` cho biết nội dung lời trả lời. `EXPIRED`, `REVOKED`, `SUPERSEDED` cho biết vì sao phiếu đã hết hiệu lực.

**Phạm vi local.** Một DB là một môi trường demo. Cookie tài khoản có hạn 24 giờ. Với phiếu chuyển tiền, MATCHED cần đủ hành động, số tiền, ngân hàng, tài khoản, cách đối chiếu độc lập và ghi chú. Bản local áp dụng điều kiện chặt này cho mọi MATCHED; với yêu cầu phi tài chính dùng UNCLEAR hoặc phản hồi phù hợp và cần bổ sung tiêu chí xác nhận theo loại hành động. Quyền Ops, workspace biệt lập và phát hành online nằm ở bước tích hợp. Phản hồi của người thân chỉ ghi nhận đối chiếu, mọi giao dịch vẫn do người dùng tự quyết.

**Bằng chứng chạy.** Hai hồ sơ Chrome độc lập với SQLite thử đã đi hết từ tạo hồ sơ, đăng ký, mời, chấp nhận, xác nhận hai phía, gửi phiếu, phủ nhận đến người gửi đọc kết quả. Chạy lại các kiểm tra API bằng `python -m unittest discover -s backend -p test_family.py -v`. Có ca cho người thứ ba, replay, sai vai, hết hạn, đổi version, thu hồi và đăng nhập lại. Đây là kiểm thử local với dữ liệu giả lập.
