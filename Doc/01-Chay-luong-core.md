# Bài 1 · Gửi một tin nhắn và mở lại hồ sơ

**Mục tiêu:** Bạn nhìn thấy cùng một tin nhắn ở hai thời điểm. Lần đầu bạn vừa lưu nó. Lần sau bạn tải lại trang và lấy nó ra từ cơ sở dữ liệu.

## 1. Chạy thử trong ba phút

1. Mở trình duyệt trên máy này và vào **http://127.0.0.1:5050**. Nếu server đã dừng, mở PowerShell trong thư mục `C:\Users\USER\Downloads\MoMo` rồi chạy `python backend/app.py`. Giữ cửa sổ đó mở. Máy mới cần chạy `python -m pip install -r backend/requirements.txt` một lần trước.
2. Nhập một tin giả lập, ví dụ “Mẹ chuyển giúp con 20 triệu, đừng gọi lại.” Bấm **Lưu trên máy**.
3. Đọc dòng **POST 201**. `201` nghĩa là server đã tạo hồ sơ. Nhìn thanh địa chỉ, phần sau `?case=` là mã của hồ sơ vừa tạo.
4. Bấm **F5**. Lần này bạn thấy **GET 200**, cùng mã, cùng nội dung. `200` nghĩa là đọc thành công. Mở **Xem dữ liệu server trả về** để thấy nội dung trong trường `source_text`.
5. Muốn tự kiểm chứng? Mở F12 → Network, chọn Fetch/XHR, nhấn F5 lần nữa. Chọn request tới `/api/cases/...` và đọc phần Response. Trang đã gọi API để lấy tin nhắn.

## 2. Bên trong xảy ra chuyện gì?

```text
Bạn bấm Lưu
  → Trình duyệt gửi POST /api/cases kèm tin nhắn
  → Python kiểm tra tin nhắn và lấy phiên của trình duyệt
  → SQLite thêm một dòng vào bảng cases (INSERT)
  ← Python trả 201 và mã hồ sơ

Bạn nhấn F5
  → Trang đọc mã hồ sơ từ thanh địa chỉ
  → Trình duyệt gửi GET /api/cases/{mã hồ sơ}
  → SQLite tìm dòng có đúng mã và đúng phiên (SELECT)
  ← Python trả 200 và tin nhắn đã lưu
```

**Frontend** là phần bạn bấm và đọc trong trình duyệt. **Backend** nhận yêu cầu rồi quyết định được lưu hoặc đọc dòng nào. **SQLite** là nơi giữ các dòng dữ liệu trong file `backend/data/cases.sqlite3`. Dừng Python rồi mở lại vẫn đọc được hồ sơ nếu bạn dùng cùng trình duyệt, cùng địa chỉ và còn cookie phiên. Một cửa sổ ẩn danh mới sẽ có phiên riêng.

Trong bốn thao tác CRUD bạn đã học, bài này dùng **Create** (tạo hồ sơ) và **Read** (đọc hồ sơ). Mã trên thanh địa chỉ cho biết muốn đọc *dòng nào*. Cookie trình duyệt giúp backend kiểm tra *dòng này thuộc phiên nào*.

## 3. Đọc code theo đường đi của tin nhắn

| Thứ tự | Mở file | Tìm đoạn nào |
|---|---|---|
| 1 | [Trang nhập tin](../backend/templates/case.html) | `form.addEventListener` lấy nội dung ô nhập. `fetch` gửi JSON đến đường dẫn ghi trên nút. |
| 2 | [Backend Python](../backend/app.py) | `create_case` đọc JSON. Tìm `INSERT INTO cases`, rồi `db.commit()` để thấy nơi ghi dữ liệu. |
| 3 | [Backend Python](../backend/app.py) | `read_case` tìm bằng `id` và `owner`. Kết quả trả về được trang đưa lên màn hình qua hàm `display`. |

## 4. Thêm AI vào hình dung trên

Nút **Gửi Gemini phân tích và lưu** gửi nội dung cho Gemini qua backend. Server yêu cầu model trích chi tiết, kiểm tra cấu trúc và so câu trích với tin gốc trước khi lưu. Bạn có thể đọc phần này sau khi hiểu hai mũi tên POST/GET. [Hàm phân tích](../backend/analyze.py).

Để thử AI, đặt hai biến `GEMINI_API_KEY` và `GEMINI_MODEL` trong môi trường chạy Python. Giá trị model là ID model Gemini hỗ trợ generateContent và JSON schema mà tài khoản của bạn có quyền dùng. Khởi động lại server sau khi cấu hình và thử bằng tin giả lập. Nếu có server chạy sẵn ở cổng 5050, bạn cũng có thể mở PowerShell mới, đặt `$env:FIRSTMIN_PORT='5051'`, chạy server rồi mở http://127.0.0.1:5051.

| Nút | Đường dẫn | Kết quả |
|---|---|---|
| Lưu trên máy | `POST /api/cases` | Lưu nội dung gốc, trả `state=DRAFT`. |
| Gửi Gemini phân tích và lưu | `POST /api/cases/analyze` | Gọi AI và lưu hồ sơ mới với `state=ANALYZED` khi thành công. Thiếu cấu hình hoặc AI lỗi trả `503`, ô nhập vẫn giữ nội dung. |

**Câu tự kiểm tra:** Vì sao F5 không sinh hồ sơ thứ hai? Sau lần lưu, trang giữ mã trong URL. Khi mở lại, trang dùng mã đó để gọi GET. Chỉ lúc bạn chủ động gửi form thì trang mới gọi POST.
