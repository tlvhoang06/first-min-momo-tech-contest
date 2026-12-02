# Bài 3 · Từ 20 triệu thành 2 triệu trên cùng một hồ sơ

## Thử trên hồ sơ vừa tạo

1. Nhấn Ctrl+C trong terminal đang chạy Flask, chạy lại `python backend/start_gemini.py` để Python nạp route mới. Dùng cùng trình duyệt, địa chỉ và cổng của lần trước. Mở lại tab có `?case=...` rồi nhấn F5.
2. Mở **Sửa chi tiết · phiên bản 1**, rồi, đổi số tiền từ `20000000` thành `2000000`. Bấm **Lưu chi tiết đã sửa**. Có thể thử bằng bản nháp giả lập nếu muốn giữ nguyên hồ sơ demo.
3. Mở **Chi tiết kỹ thuật** để thấy **PATCH 200**, cùng ID, tiêu đề chuyển thành **phiên bản 2**. Mở **Lịch sử phiên bản** để thấy giá trị ban đầu và số tiền người dùng sửa.
4. Nhấn F5. Trang phải trả GET 200, hiện số tiền 2 triệu, còn nguyên tin nguồn và hai bản trong lịch sử.

## Đọc code theo một lần bấm

| Thứ tự | Ctrl+P trong VS Code | Dữ liệu đi đâu? |
|---|---|---|
| 1 | `backend/static/case-editor.js:6` | `showCaseEditor` nhận JSON từ GET, điền `details` vào các ô và giữ số phiên bản đang xem. |
| 2 | `backend/static/case-editor.js:34` | Khi bấm lưu, JavaScript so giá trị trong từng ô với dữ liệu đã đọc và gom các trường khác nhau vào `changes`. |
| 3 | `backend/static/case-editor.js:50` | Trình duyệt gửi PATCH. Ví dụ body là `{"expected_version":1,"changes":{"amount_vnd":2000000}}`. |
| 4 | `backend/app.py:245` | Flask vào `update_case`, kiểm tra phiên, kiểu dữ liệu rồi mở transaction ghi. Câu SELECT kiểm tra mã hồ sơ và chủ phiên. |
| 5 | `backend/app.py:293` | Nếu đúng version, server ghi thêm một dòng vào `case_versions` rồi commit. Bản đầu vẫn đọc từ `cases`, các lần sửa nằm ở bảng mới. |
| 6 | `backend/static/case-editor.js:56` | Sau khi nhận JSON, JavaScript gọi `display` để cập nhật giao diện và lịch sử. Khi F5, `read_case` đọc lại các dòng đã ghi. |

**Vì sao Update lại dùng INSERT?** Với người dùng, PATCH cập nhật hồ sơ. Với SQLite, ta giữ lịch sử bằng cách thêm một dòng cho mỗi phiên bản. Tin “chuyển 20 triệu” vẫn là bằng chứng ban đầu; số tiền 2 triệu là thông tin do người dùng đối chiếu và sửa. Gemini chỉ được gọi ở lần phân tích, nên phần hướng dẫn AI trên trang vẫn gắn với tin gốc.

**Tự thử xung đột:** Mở cùng URL trong hai tab. Sửa và lưu ở tab A, sau đó sửa ở tab B trước khi F5. B sẽ nhận 409 vì nó vẫn gửi số phiên bản cũ. Nhờ vậy một tab cũ không thể vô tình ghi đè điều vừa được đối chiếu ở tab kia.

**Đã kiểm tra:** Chrome với DB thử riêng đã bấm lưu bản nháp, sửa số tiền, tải lại và đếm đủ hai phiên bản. Kiểm thử API với hồ sơ phân tích giả lập theo định dạng DB cũ đã xác nhận giữ số tiền gốc, số 0 đầu tài khoản, chặn phiên khác và xử lý hai lần sửa đồng thời. Hồ sơ thật của bạn dùng để tự kiểm tra trên máy.
