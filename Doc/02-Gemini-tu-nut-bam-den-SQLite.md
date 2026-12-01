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
| 1 | `backend/templates/case.html:107` → dòng 130 | Bấm nút kích hoạt `submit`. JavaScript lấy route từ nút, đóng gói tin thành JSON rồi `await fetch` để đợi Flask. |
| 2 | `backend/app.py:147` → dòng 197 | Flask gọi `create_case`. Với lần gửi mới hợp lệ tới route kết thúc bằng `/analyze`, Python gọi `analyze_text(text)`. |
| 3 | `backend/analyze.py:54` → dòng 73 | Python lấy key và model từ môi trường. Nó gửi một POST thứ hai qua HTTPS đến Google, kèm tin gốc, hướng dẫn phân tích và mẫu cấu trúc JSON mong muốn. |
| 4 | `backend/analyze.py:83` → dòng 103 | Python kiểm tra HTTP, đọc JSON, đối chiếu cấu trúc và câu trích với nguồn, rồi `return result`. Đến đây mới có kết quả trong bộ nhớ. |
| 5 | `backend/app.py:197` → dòng 205 → dòng 209 | Quay lại đúng dòng gọi hàm. `json.dumps` biến kết quả thành chuỗi. `INSERT` thêm hồ sơ, `commit()` xác nhận ghi xuống SQLite. |
| 6 | `backend/app.py:211` → `backend/templates/case.html:139` | Flask trả JSON và `201`. JavaScript đang đợi được chạy tiếp, lưu ID vào URL rồi gọi `display` để hiện kết quả. |
| 7 | `backend/app.py:124` · `read_case` | Khi F5, Flask dùng `SELECT` tìm đúng mã và chủ phiên. `case_response` đọc chuỗi JSON đã lưu để trả kết quả về trang. |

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

| Thấy gì | Kiểm tra ở đâu? |
|---|---|
| Terminal báo lỗi HTTP khi lấy danh sách model | Kiểm tra project và key trong AI Studio. Nếu là 403, xem quyền hoặc giới hạn API của key. |
| Mã model chưa khớp danh sách | Chạy lại và sao chép đúng ID in ở terminal, ví dụ định dạng `gemini-…-flash`. |
| UI báo `503 ANALYSIS_UNAVAILABLE` | Kiểm tra đúng cổng, model nhận văn bản và hỗ trợ JSON schema, quota trong AI Studio và kết nối mạng. Backend cũng dùng 503 nếu phản hồi AI sai cấu trúc hoặc câu trích sai nguồn. Riêng mã 503 chưa xác định nguyên nhân nào đã xảy ra. |
| HTTP 201 nhưng `state=DRAFT` | Xem route trong Network. Nút **Lưu trên máy** gửi tới `/api/cases`. Nút Gemini gửi tới `/api/cases/analyze`. |

**Trạng thái kiểm chứng khi viết bài:** Đã dùng phản hồi Google mô phỏng để kiểm tra POST 201, JSON thực ghi vào SQLite thử, GET 200 và nhánh lỗi 503. Lượt gọi Google thật cần key và model của phiên local.
