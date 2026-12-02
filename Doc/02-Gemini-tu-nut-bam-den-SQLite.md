# Bài 2 · Từ nút Gemini đến một dòng trong SQLite

Bạn đã biết `POST` tạo hồ sơ và `GET` đọc lại. Bài này thêm một bước vào giữa lần POST: Python gửi tin nhắn cho Gemini, kiểm tra kết quả rồi mới ghi cả tin gốc và kết quả vào cùng một dòng. Dùng tin giả lập để thử.

## A. Cấu hình trong VS Code

1. Mở [Google AI Studio – API Keys](https://aistudio.google.com/apikey) và đăng nhập bằng tài khoản của bạn.
2. Chọn key của project dùng cho bài này hoặc bấm **Create API key**, chọn project và tạo key. Nếu project có sẵn chưa xuất hiện, mở **Projects → Import projects** rồi quay về **API Keys**. Sao chép key để dán vào terminal ở bước 5. [Hướng dẫn của Google](https://ai.google.dev/gemini-api/docs/api-key).
3. Trong VS Code, mở thư mục `C:\Users\USER\Downloads\MoMo`. Chọn **Terminal → New Terminal**. Nếu máy mới báo thiếu thư viện, chạy `python -m pip install -r backend/requirements.txt`.
4. Gõ `python backend/start_gemini.py` rồi nhấn Enter. Đây là chương trình cấu hình phía backend.
5. Khi thấy **Dán Gemini API key**, dán key vào terminal rồi Enter. Màn hình trống trong lúc dán là hành vi bình thường. Chương trình đọc kín bằng `getpass`. Giữ key ở lời nhắc này, ngoài code, ảnh chụp và chat.
6. Chờ danh sách ID từ Google. Chọn một model **Gemini Flash dùng cho văn bản**, có **Structured outputs** theo trang thông tin model. Chép nguyên ID xuất hiện ở terminal, bỏ qua các biến thể chuyên tạo ảnh, audio hoặc TTS. Lệnh đã lọc các model có `generateContent`; quyền tạo kết quả và quota được kiểm tra khi gửi tin thật. [Danh mục model](https://ai.google.dev/gemini-api/docs/models) · [Đầu ra có cấu trúc](https://ai.google.dev/gemini-api/docs/structured-output).
7. Dán ID ở lời nhắc **Nhập ID model** rồi Enter. Chương trình đặt `GEMINI_API_KEY` và `GEMINI_MODEL` trong tiến trình này và chạy Flask. Đóng terminal sẽ kết thúc phiên cấu hình này.
8. Giữ terminal mở. Dùng đúng địa chỉ ở dòng **Running on**. Mặc định bài này dùng **http://127.0.0.1:5051**. Cổng 5050 có thể đang chạy bài CRUD với cấu hình khác. Nếu 5051 đã bận, đặt `$env:FIRSTMIN_PORT='5052'` trong terminal và chạy lại bước 4.

## B. Gửi đúng một tin nhắn

1. Mở trang ở bước A8. Bấm **F12 → Network**, bật **Preserve log** rồi chọn **Fetch/XHR**.
2. Nhập tin giả lập **Mẹ chuyển giúp con 20 triệu, đừng gọi lại.**
3. Bấm **Gửi Gemini phân tích và lưu** một lần. Trong Network, chọn request `analyze`. **Payload** là JSON mà trình duyệt gửi cho Python. Lời gọi từ Python tới Google diễn ra phía server.
4. Nếu thành công lần đầu, **Response** có HTTP `201`, `state="ANALYZED"`, một `case_id` và đối tượng `analysis`. Ghi lại `case_id`.
5. Mở **Xem dữ liệu server trả về**. Tự đối chiếu `amount_vnd` với “20 triệu”, `bank_code` và `account_number` với phần thông tin còn thiếu. Đọc từng `evidence[].quote` trong tin gốc, rồi xem `next_action` có giúp người nhận kiểm chứng yêu cầu không. Đây là tiêu chí kiểm tra chất lượng, còn câu chữ thực tế tùy model.
6. Bấm **F5**. Tìm **GET /api/cases/{id}** trong Network. Kiểm tra cùng ID, cùng kết quả và HTTP `200`. Backend đang đọc dữ liệu đã lưu.

## C. Đọc code đúng thứ tự thực thi

Trong VS Code, nhấn **Ctrl+P**, dán một vị trí trong bảng rồi Enter.

| Lượt | Vị trí | Ai chuyển cho ai? |
|---|---|---|
| Cấu hình | `backend/start_gemini.py` · `main` → `list_models` | Terminal nhận key ẩn. Python hỏi Google danh sách model; sau khi bạn chọn, Python khởi động `app.py`. |
| 1 | `backend/templates/case.html:112` → dòng 135 | Bấm nút kích hoạt `submit`. JavaScript lấy route từ nút, đóng gói tin thành JSON rồi `await fetch` để đợi Flask. |
| 2 | `backend/app.py:167` → dòng 217 | Flask gọi `create_case`. Với lần gửi mới hợp lệ tới route kết thúc bằng `/analyze`, Python gọi `analyze_text(text)`. |
| 3 | `backend/analyze.py:54` → dòng 73 | Python lấy key và model từ môi trường. Nó gửi một POST thứ hai qua HTTPS đến Google, kèm tin gốc, hướng dẫn phân tích và mẫu cấu trúc JSON mong muốn. |
| 4 | `backend/analyze.py:83` → dòng 103 | Python kiểm tra HTTP, đọc JSON, đối chiếu cấu trúc và câu trích với nguồn, rồi `return result`. Đến đây mới có kết quả trong bộ nhớ. |
| 5 | `backend/app.py:217` → dòng 225 → dòng 229 | Quay lại đúng dòng gọi hàm. `json.dumps` biến kết quả thành chuỗi. `INSERT` thêm hồ sơ, `commit()` xác nhận ghi xuống SQLite. |
| 6 | `backend/app.py:231` → `backend/templates/case.html:144` | Flask trả JSON và `201`. JavaScript đang đợi được chạy tiếp, lưu ID vào URL rồi gọi `display` để hiện kết quả. |
| 7 | `backend/app.py:145` · `read_case` | Khi F5, Flask dùng `SELECT` tìm đúng mã và chủ phiên. `case_response` đọc chuỗi JSON đã lưu để trả kết quả về trang. |

## D. Xem tận mắt dòng đã ghi

Mở **terminal thứ hai** trong thư mục MoMo, giữ terminal chạy Flask mở. Gõ `python` rồi Enter để vào dấu nhắc `>>>`. Gõ từng dòng dưới đây. Ở dòng `input`, chờ `case_id>` hiện ra rồi dán mã hồ sơ từ trang.

```python
import sqlite3, json  # Đọc DB bằng SQLite và mở kết quả AI bằng JSON.
db = sqlite3.connect("file:backend/data/cases.sqlite3?mode=ro", uri=True)  # Chỉ đọc.
db.row_factory = sqlite3.Row  # Dùng tên cột để lấy dữ liệu.
case_id = input("case_id> ").strip()  # Dán mã bạn vừa nhận.
sql = "SELECT id, route, text, analysis FROM cases WHERE id = ?"
row = db.execute(sql, (case_id,)).fetchone()  # Gắn ID vào dấu ? rồi lấy một dòng.
print(dict(row) if row else "Không tìm thấy ID")  # Xem bốn cột đã lưu.
```

Nếu đã tìm thấy dòng có `analysis`, gõ thêm:

```python
analysis = json.loads(row["analysis"])  # Chuyển chuỗi JSON trong DB thành dữ liệu Python.
print(analysis["next_action"])  # So với hướng dẫn đang hiển thị trên trang.
db.close()  # Đóng kết nối chỉ đọc.
exit()  # Quay về PowerShell.
```

Đối chiếu **ba giá trị** giữa Network và DB: cùng `case_id`, cùng tin gốc và cùng `analysis.next_action`. Cột `route` của lần thử này là `/api/cases/analyze`. Nếu chạy với biến `FIRSTMIN_DB` riêng, dùng đúng file DB của server đó.

## Khi thử gặp lỗi

**Nếu terminal dừng ngay sau khi dán key với HTTP 400**, lỗi xảy ra ở bước A6. Python đang gửi `GET /v1beta/models`; chương trình chưa hỏi tên model, chưa gửi tin nhắn và chưa ghi hồ sơ. Mã 400 riêng lẻ chưa cho biết nguyên nhân.

1. Mở **API Keys** trong AI Studio, tìm dòng key của đồ án và bấm **Copy** để lấy giá trị đầy đủ. Tên key và số project là nhãn quản lý.
2. Trong PowerShell của VS Code, chạy `Remove-Item Env:GEMINI_API_KEY -ErrorAction SilentlyContinue` để bỏ giá trị cũ trong riêng terminal này, rồi chạy lại `python backend/start_gemini.py`.
3. Dán tại lời nhắc ẩn và nhấn Enter một lần. Nếu thấy danh sách ID, chuyển sang A6 để chọn model. Nếu lỗi, đọc phần sau mã HTTP. `API_KEY_INVALID` nghĩa là Google đã báo key không hợp lệ. `INVALID_ARGUMENT` chung chỉ cho biết Google từ chối một tham số. Có thể chia sẻ dòng mã lỗi mà chương trình in để kiểm tra tiếp.

| Thấy gì | Kiểm tra ở đâu? |
|---|---|
| Terminal báo lỗi HTTP khi lấy danh sách model | Kiểm tra project và key trong AI Studio. Nếu là 403, xem quyền hoặc giới hạn API của key. |
| Mã model chưa khớp danh sách | Chạy lại và sao chép đúng ID in ở terminal, ví dụ định dạng `gemini-…-flash`. |
| UI báo `503 ANALYSIS_UNAVAILABLE` | Đọc dòng thông báo dưới nút hoặc trường `error.message` của request `analyze` trong Network. Nếu vẫn thấy câu cũ “Chưa phân tích được. Kiểm tra cấu hình Gemini hoặc lưu hồ sơ trước”, dừng Flask bằng Ctrl+C trong terminal chạy nó, chạy lại `python backend/start_gemini.py`, rồi mở đúng URL ở dòng Running on. |
| UI báo thiếu key/model | Trang đang gọi một server chưa có cấu hình Gemini. Khởi động bằng launcher và dùng đúng cổng của nó. |
| UI hiện `Gemini HTTP 429`, `403` hoặc `400` | 429: xem quota/hạn mức theo model. 403: xem quyền key/project. 400: kiểm tra cấu hình key và khả năng trả JSON schema của model. Danh sách model hiện ra chỉ xác nhận bước liệt kê đã thành công. |
| UI báo câu trích sai nguồn, thiếu bằng chứng hoặc sai cấu trúc | Google đã trả lời nhưng bước kiểm tra kết quả thất bại. Tin vẫn nằm trong ô nhập để thử lại; backend dừng ở `create_case` trước `INSERT`. |
| HTTP 201 nhưng `state=DRAFT` | Xem route trong Network. Nút **Lưu trên máy** gửi tới `/api/cases`. Nút Gemini gửi tới `/api/cases/analyze`. |

**Kiểm tra ngày 02/12/2026:** Sau hai lượt Gemini trả 503, một lượt phân tích thật với tin giả lập “Chuyển tôi 20 triệu” đã trả POST 201. Truy vấn SQLite theo đúng ID trong ảnh đã tìm thấy route `/api/cases/analyze`, số tiền `20000000`, ngân hàng và tài khoản đều `null`, trạng thái dữ kiện `INCOMPLETE`. Bước tự kiểm tra trên phiên trình duyệt đã tạo hồ sơ: giữ server chạy, bấm F5, đối chiếu mã ở dòng GET 200 với mã POST 201 trước đó. Luồng GET cũng đã được kiểm tra riêng với dữ liệu mô phỏng.
