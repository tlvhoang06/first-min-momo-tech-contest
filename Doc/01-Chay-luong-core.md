# Bài 1 · Gửi một tin nhắn và mở lại hồ sơ

**Mục tiêu:** Bạn nhìn thấy cùng một tin nhắn ở hai thời điểm. Lần đầu bạn vừa lưu nó. Lần sau bạn tải lại trang và lấy nó ra từ cơ sở dữ liệu.

## 1. Chạy thử trong ba phút

1. Mở trình duyệt trên máy này và vào **http://127.0.0.1:5050**. Nếu server đã dừng, mở PowerShell trong thư mục `C:\Users\USER\Downloads\MoMo` rồi chạy `python backend/app.py`. Giữ cửa sổ đó mở. Máy mới cần chạy `python -m pip install -r backend/requirements.txt` một lần trước.
2. Nhập một tin giả lập, ví dụ “Mẹ chuyển giúp con 20 triệu, đừng gọi lại.” Bấm **Lưu bản nháp**.
3. Mở **Chi tiết kỹ thuật** và đọc dòng **POST 201**. `201` nghĩa là server đã tạo hồ sơ. Nhìn thanh địa chỉ, phần sau `?case=` là mã của hồ sơ vừa tạo.
4. Bấm **F5**. Mở **Chi tiết kỹ thuật** để thấy **GET 200**, cùng mã, cùng nội dung. `200` nghĩa là đọc thành công. Mở **Chi tiết kỹ thuật** để thấy nội dung trong trường `source_text`.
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

## 3. Mở VS Code và đi theo một lần chạy

Python chạy ở server, JavaScript chạy ở trình duyệt. Trong cùng một bên, tên hàm kèm dấu ngoặc như `owner_id()` là lời gọi trực tiếp. Giữa hai bên, `fetch` gửi một yêu cầu HTTP. Flask dùng **phương thức + đường dẫn** để chọn hàm Python. Khi hàm trả kết quả, trình duyệt tiếp tục sau `await`.

Mở thư mục MoMo trong VS Code. Nhấn **Ctrl+P**, gõ đường dẫn có số dòng trong bảng rồi nhấn Enter. Ví dụ `backend/app.py:167` đưa bạn thẳng tới `create_case`. Tên hàm bên cạnh giúp bạn tìm lại khi file thay đổi.

### Lượt A · Bật server rồi mở trang lần đầu

| Thứ tự | Vị trí trong VS Code | Điều gì chạy và chuyển đi đâu? |
|---|---|---|
| 1 | `backend/app.py:35` · `app = Flask(...)` | Khi chạy `python backend/app.py`, Python nạp thư viện, tạo ứng dụng, ghi nhớ các định nghĩa hàm và đăng ký các dòng `@app.get`, `@app.post`. Flask nhờ đó biết sẽ chuyển request nào đến hàm nào. |
| 2 | `backend/app.py:301` · `__main__` | Chạy đến cuối file, Python gọi `init_db()` (dòng 43) để mở DB và chuẩn bị bảng. Hàm kết thúc, Python quay về dưới dòng vừa gọi và chạy `app.run(...)` để chờ request. |
| 3 | `backend/app.py:103` · `home` | Bạn mở địa chỉ server. Trình duyệt gửi **GET /**. Flask gọi `home()`; hàm đọc file HTML của màn Lan, cấp cookie nếu cần rồi trả trang. Mỗi phản hồi đều đi qua `private_response` để đặt header bộ nhớ đệm. |
| 4 | `backend/static/lan.js:84` · `addEventListener` | Trình duyệt đọc trang và đăng ký hàm xử lý sự kiện gửi. Thân hàm này chờ bạn bấm nút. JavaScript tiếp tục xuống dòng 126 để gọi openPage và kiểm tra URL. Lần đầu chưa có mã hồ sơ, trang đợi bạn nhập. |

### Lượt B · Bấm “Lưu bản nháp”

| Thứ tự | Vị trí trong VS Code | Điều gì chạy và chuyển đi đâu? |
|---|---|---|
| 1 | `backend/static/lan.js:84` · sự kiện `submit` | Giờ thân hàm mới chạy. Nó đọc ô nhập, lấy route từ nút vừa bấm, tạo JSON và mã lần gửi. |
| 2 | `backend/static/lan.js:103` · `await fetch(route, ...)` | Trình duyệt gửi **POST /api/cases** và đợi. Đây là chỗ bạn **chuyển từ đọc HTML/JS sang đọc Python**. |
| 3 | `backend/app.py:167` · `create_case` | Flask đã đăng ký route POST với hàm này. Hàm gọi `owner_id()`, kiểm tra JSON, rồi tra mã lần gửi. Với nội dung và key mới, luồng đi tiếp đến phần ghi. |
| 4 | `backend/app.py:225` · `INSERT` | SQLite thêm một dòng. Dòng 229 gọi `commit()` để xác nhận ghi. Hàm gọi `case_response` (dòng 124), hàm này gọi `reply` (dòng 65) để tạo JSON và mã HTTP **201**. |
| 5 | `backend/static/lan.js:103` · quay về sau `await` | Đọc tiếp xuống `response.json()`, rồi `history.replaceState` (dòng 108) gắn mã hồ sơ vào URL. `display` (dòng 49) hiện nội dung. Thẻ vừa thấy dùng chính JSON từ POST. |

### Lượt C · Nhấn F5 trên hồ sơ vừa lưu

1. Trình duyệt tải lại trang qua **GET /?case=…**. Flask lại vào `home()`. Phần sau dấu hỏi là tham số của trang.
2. Đọc `backend/static/lan.js:126`. Hàm `openPage` ở dòng 61 đọc mã từ URL rồi chuyển đến lệnh GET ở dòng 69.
3. Tại dòng 69, `fetch` gửi **GET /api/cases/{id}**. Chuyển sang `backend/app.py:145`, hàm `read_case`. Chú ý tên gần giống nhau: `openPage` chạy trong trình duyệt, `read_case` chạy trong Python.
4. Python chạy `SELECT ... WHERE id=? AND owner=?`. Có dòng phù hợp thì `case_response` trả **200**. Quay về sau `await fetch` ở dòng 69, JavaScript đọc JSON và gọi lại `display`.

### Lượt D · Nếu bấm nút Gemini

Đi lại lượt B đến bước 3 với **POST /api/cases/analyze**. Tại `backend/app.py:217`, Python gọi trực tiếp `analyze_text(text)`. Mở `backend/analyze.py:54`. Hàm đọc cấu hình, gửi HTTP sang Gemini (dòng 73), kiểm tra kết quả (dòng 89) và trả dữ liệu cho đúng dòng 217 đã gọi nó. Từ đó đi tiếp đến `INSERT`. Thiếu khóa, model, hoặc kết quả sai cấu trúc thì backend trả **503** trước bước ghi. Trang hiện lỗi và giữ tin đã nhập.

**Bài tự kiểm tra trước khi sang AI:** Trong F12 → Network, bật **Preserve log**. Bấm Lưu, ghi lại mã hồ sơ từ phản hồi **POST 201**, nhấn F5 rồi tìm mã đó trong phản hồi **GET 200**. Sau đó thử trả lời bằng lời của bạn: “Dòng nào gửi request? Dòng nào ghi DB? Điều gì khiến F5 đi vào hàm đọc?”

## 4. Thêm AI vào hình dung trên

Làm tiếp [Bài 2 · Cấu hình Gemini và kiểm tra một hồ sơ trong SQLite](02-Gemini-tu-nut-bam-den-SQLite.md) để chạy luồng này trong VS Code.

Nút **Phân tích tin nhắn** gửi nội dung cho Gemini qua backend. Server yêu cầu model trích chi tiết, kiểm tra cấu trúc và so câu trích với tin gốc trước khi lưu. Bạn có thể đọc phần này sau khi hiểu hai mũi tên POST/GET. [Hàm phân tích](../backend/analyze.py).

Để thử AI, đặt hai biến `GEMINI_API_KEY` và `GEMINI_MODEL` trong môi trường chạy Python. Giá trị model là ID model Gemini hỗ trợ generateContent và JSON schema mà tài khoản của bạn có quyền dùng. Khởi động lại server sau khi cấu hình và thử bằng tin giả lập. Nếu có server chạy sẵn ở cổng 5050, bạn cũng có thể mở PowerShell mới, đặt `$env:FIRSTMIN_PORT='5051'`, chạy server rồi mở http://127.0.0.1:5051.

| Nút | Đường dẫn | Kết quả |
|---|---|---|
| Lưu bản nháp | `POST /api/cases` | Lưu nội dung gốc, trả `state=DRAFT`. |
| Phân tích tin nhắn | `POST /api/cases/analyze` | Gọi AI và lưu hồ sơ mới với `state=ANALYZED` khi thành công. Thiếu cấu hình hoặc AI lỗi trả `503`, ô nhập vẫn giữ nội dung. |

**Câu tự kiểm tra:** Vì sao F5 không sinh hồ sơ thứ hai? Sau lần lưu, trang giữ mã trong URL. Khi mở lại, trang dùng mã đó để gọi GET. Chỉ lúc bạn chủ động gửi form thì trang mới gọi POST.
