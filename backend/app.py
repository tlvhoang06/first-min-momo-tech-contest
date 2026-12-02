"""FirstMin local text-case flow. Start with python backend/app.py."""
# Băm mã phiên trước khi dùng nó để tra chủ hồ sơ.
import hashlib
# Đổi qua lại giữa chuỗi JSON lưu trong SQLite và dữ liệu Python.
import json
# Đọc cấu hình do người chạy server đặt trong môi trường.
import os
# Kiểm tra hình dạng của cookie phiên bằng biểu thức chính quy.
import re
# Sinh mã ngẫu nhiên khó đoán cho mỗi phiên trình duyệt.
import secrets
# Mở file SQLite và chạy lệnh SQL.
import sqlite3
# Đóng kết nối khi ra khỏi khối with, kể cả khi return sớm.
from contextlib import closing
# Lấy giờ UTC để ghi thời điểm trả lời.
from datetime import datetime, timezone
# Ghép đường dẫn file theo hệ điều hành.
from pathlib import Path
# UUID kiểm tra mã lần gửi; uuid4 sinh mã mới cho request và hồ sơ.
from uuid import UUID, uuid4

# Nhận diện lỗi HTTP khi gọi dịch vụ AI.
import requests
# Flask định tuyến HTTP, request chứa dữ liệu đến, các hàm còn lại tạo phản hồi.
from flask import Flask, jsonify, make_response, request
# Nhận diện trường hợp JSON của AI sai cấu trúc.
from jsonschema import ValidationError

# Nạp hàm phân tích; hàm này chỉ chạy khi được gọi trong create_case.
from analyze import analyze_text, analysis_error_message
from family import init_family, register_family, signed_in_name  # Dùng cùng danh tính cho hồ sơ và phiếu.

# Tạo ứng dụng và để Flask tìm thư mục templates cạnh file này.
app = Flask(__name__)
# Giới hạn kích thước request theo byte và tên máy chủ được chấp nhận.
app.config.update(MAX_CONTENT_LENGTH=64_000, TRUSTED_HOSTS=["127.0.0.1", "localhost"])
# Cho phép chọn DB qua FIRSTMIN_DB, mặc định dùng file trong backend/data.
database = Path(os.getenv("FIRSTMIN_DB", str(Path(__file__).parent / "data" / "cases.sqlite3")))


# Python ghi nhớ hàm này lúc nạp file. Khối __main__ ở cuối file mới gọi nó.
def init_db():
    # Tạo thư mục chứa DB nếu chạy lần đầu.
    database.parent.mkdir(parents=True, exist_ok=True)
    # Mở hoặc tạo file DB rồi đóng kết nối sau khi dùng.
    with closing(sqlite3.connect(database)) as db:
        # Tạo bảng nếu chưa có. id là khóa chính, owner là chủ phiên, route là đường dẫn POST. Hai cột kế tiếp giữ mã lần gửi và tin gốc. analysis có thể trống. UNIQUE chặn trùng lần gửi trong cùng phiên và route.
        db.execute("""CREATE TABLE IF NOT EXISTS cases (
            id TEXT PRIMARY KEY, owner TEXT NOT NULL, route TEXT NOT NULL,
            send_key TEXT NOT NULL, text TEXT NOT NULL, analysis TEXT,
            UNIQUE(owner, route, send_key)
        )""")
        # Phiên bản 1 lấy từ cases; mỗi lần sửa thực sự ghi thêm một bản chi tiết riêng.
        db.execute("""CREATE TABLE IF NOT EXISTS case_versions (
            case_id TEXT NOT NULL REFERENCES cases(id), version INTEGER NOT NULL,
            details TEXT NOT NULL, changed_fields TEXT NOT NULL,
            PRIMARY KEY(case_id, version))""")
        init_family(db)  # Tạo bảng tài khoản, liên kết và phiếu trên cả DB cũ.
        # Hoàn tất phần khởi tạo trước khi server nhận request.
        db.commit()


# Dùng chung cho cả nhánh thành công và nhánh lỗi.
def reply(http_status, **body):
    # Ghép các trường body với mã request và giờ server. Flask nhận cặp (JSON, mã HTTP).
    return jsonify(request_id=str(uuid4()), server_time=datetime.now(timezone.utc).isoformat(), **body), http_status


# Gói lỗi theo cùng cấu trúc để JavaScript có thể đọc data.error.message.
def error(status, code, message):
    # Trả ngay kết quả từ reply cho hàm đã gọi error.
    return reply(status, error={"code": code, "message": message})


# Tìm chủ hồ sơ dựa trên cookie trình duyệt tự gửi kèm request.
def owner_id():
    if request.cookies.get("firstmin_family"):
        # Tài khoản đăng nhập lại ở trình duyệt khác vẫn đọc được hồ sơ của chính mình.
        with closing(sqlite3.connect(database)) as db:
            name = signed_in_name(db)
        if name:
            return "family:" + name
    # Đọc cookie, dùng chuỗi rỗng nếu trình duyệt chưa có phiên.
    cookie = request.cookies.get("firstmin_local", "")
    # Chỉ nhận mã gồm đúng 64 ký tự hex viết thường.
    if re.fullmatch(r"[a-f0-9]{64}", cookie):
        # Trả mã băm để tìm dữ liệu của phiên. Nếu cookie sai, hàm kết thúc với None.
        return hashlib.sha256(cookie.encode()).hexdigest()


# Flask đăng ký hàm bên dưới để chạy sau mỗi lần tạo phản hồi.
@app.after_request
def private_response(response):
    # Yêu cầu trình duyệt tránh lưu bản phản hồi vào bộ nhớ đệm.
    response.headers["Cache-Control"] = "no-store"
    # Trả phản hồi đã thêm header cho Flask để gửi về trình duyệt.
    return response


# Khi nhận GET /, Flask chọn home.
@app.get("/")
def home():
    # Trang chính và đường dẫn trực tiếp dùng cùng màn Lan; phản hồi này cấp cookie chủ hồ sơ.
    response = make_response((Path(app.static_folder) / "lan.html").read_text(encoding="utf-8"))
    # Trang mới cần một mã phiên nếu cookie hiện tại chưa hợp lệ.
    if not owner_id():
        # Sinh 32 byte ngẫu nhiên thành 64 ký tự hex. HttpOnly để trình duyệt giữ cookie ngoài JavaScript.
        response.set_cookie("firstmin_local", secrets.token_hex(32), httponly=True,
                            # Giới hạn cookie cho yêu cầu cùng site và đặt thời hạn bảy ngày.
                            samesite="Strict", max_age=7 * 24 * 3600)
    # Trả trang về trình duyệt. Trình duyệt đọc HTML và chạy phần script.
    return response


# Đăng ký đường dẫn riêng để kiểm tra server đang nhận request.
@app.get("/health")
def health():
    # Trả JSON nhỏ cho người kiểm tra tình trạng server.
    return jsonify(status="ok")


# Cả đường tạo và đường đọc đều gọi hàm này để dựng kết quả.
def case_response(row, status, versions=()):
    # Tách ba giá trị của dòng dữ liệu theo đúng thứ tự.
    case_id, text, analysis = row
    # Bản đầu lấy các trường Gemini đã đọc; bản nháp có thể được chủ phiên nhập tay.
    original = json.loads(analysis) if analysis else {}
    # Giữ nguyên lịch sử khi trường thiếu bằng cách dùng null cho cả hồ sơ cũ.
    history = [{"version": 1, "details": {k: original.get(k) for k in EDIT_FIELDS}, "changed_fields": []}]
    # Ghép các bản đã sửa theo thứ tự SQLite trả về, từ cũ đến mới.
    for version, details, changed in versions:
        history.append({"version": version, "details": json.loads(details), "changed_fields": json.loads(changed)})
    # Bản cuối là dữ liệu đối chiếu hiện hành; analysis luôn mô tả lần AI đọc tin gốc.
    return reply(status, case_id=case_id, case_version=history[-1]["version"], source_text=text,
                 details=history[-1]["details"], history=history,
                 # Phân biệt hồ sơ đã có kết quả AI với bản nháp.
                 state="ANALYZED" if analysis else "DRAFT",
                 # Giải mã JSON đã lưu thành dữ liệu cho UI. Bản nháp nhận null.
                 analysis=json.loads(analysis) if analysis else None)


# Flask lấy phần đường dẫn sau /api/cases/ và truyền vào tham số case_id.
@app.get("/api/cases/<case_id>")
def read_case(case_id):
    # Kiểm tra phiên trước khi đọc dữ liệu riêng.
    if not owner_id():
        # Trả HTTP 401 và dừng tại đây nếu thiếu phiên.
        return error(401, "SESSION_REQUIRED", "Mở trang chủ để bắt đầu phiên.")
    # Mở kết nối chỉ cho lần đọc này.
    with closing(sqlite3.connect(database)) as db:
        # SELECT lấy ba cột của dòng có đúng mã hồ sơ và đúng chủ.
        row = db.execute("SELECT id, text, analysis FROM cases WHERE id=? AND owner=?",
                         # Gắn giá trị vào hai dấu ? theo thứ tự. fetchone lấy một dòng hoặc None.
                         (case_id, owner_id())).fetchone()
        # Chỉ đọc lịch sử sau khi đã xác nhận hồ sơ thuộc đúng phiên.
        if row is None:
            return error(404, "CASE_NOT_FOUND", "Hồ sơ không khả dụng trong phiên này.")
        # F5 đọc bản mới nhất cùng các lần sửa đã lưu.
        return case_response(row, 200, read_versions(db, case_id))


# Nút Lưu trên máy gửi POST đến route này.
@app.post("/api/cases")
# Nút Gemini gửi POST đến route này. Cả hai cùng vào create_case.
@app.post("/api/cases/analyze")
def create_case():
    # Lấy mã chủ phiên từ cookie đi cùng lần gửi.
    owner = owner_id()
    # Kiểm tra trình duyệt đã có phiên hay chưa.
    if not owner:
        # Dừng trước khi ghi dữ liệu nếu thiếu phiên.
        return error(401, "SESSION_REQUIRED", "Mở trang chủ để bắt đầu phiên.")
    # Đọc JSON từ request. silent=True cho phép tự xử lý JSON sai.
    body = request.get_json(silent=True)
    # Yêu cầu một đối tượng JSON có input_type bằng text.
    if not isinstance(body, dict) or body.get("input_type") != "text":
        # Báo 422 để người gọi sửa dữ liệu gửi lên.
        return error(422, "INVALID_INPUT", "Cần gửi một tin nhắn dạng text.")
    # Lấy nội dung gốc sẽ lưu vào SQLite.
    text = body.get("text")
    # Kiểm tra kiểu chuỗi, nội dung sau khi bỏ khoảng trắng và giới hạn độ dài.
    if not isinstance(text, str) or not text.strip() or len(text) > 8000:
        # Dừng xử lý và gửi thông báo về form.
        return error(422, "INVALID_INPUT", "Nhập từ 1 đến 8.000 ký tự có nội dung.")
    # Thử đọc mã lần gửi mà JavaScript đặt trong header.
    try:
        # Chuẩn hóa mã theo định dạng UUID.
        key = str(UUID(request.headers.get("Idempotency-Key", "")))
    # UUID ném ValueError nếu mã trống hoặc sai định dạng.
    except ValueError:
        # Trả lỗi để client sửa mã gửi.
        return error(422, "INVALID_INPUT", "Thiếu mã UUID cho lần gửi.")
    # Mở DB để tra lần gửi cũ và ghi hồ sơ mới khi cần.
    with closing(sqlite3.connect(database)) as db:
        # Ba giá trị xác định một lần gửi trong phiên này.
        params = (owner, request.path, key)
        # Tìm hồ sơ đã lưu với cùng phiên, route và mã gửi.
        existing = db.execute("SELECT id, text, analysis FROM cases WHERE owner=? AND route=? AND send_key=?",
                              # Truyền bộ tham số vào truy vấn và lấy dòng đầu tiên.
                              params).fetchone()
        # Nếu đã có hồ sơ, xử lý như một lần gửi lại.
        if existing:
            # So văn bản đã lưu với văn bản lần này.
            if existing[1] != text:
                # Trả 409 khi mã cũ bị dùng cho nội dung khác.
                return error(409, "KEY_PAYLOAD_CONFLICT", "Mã lần gửi đã dùng cho nội dung khác.")
            # Cùng nội dung thì trả hồ sơ cũ và kết thúc trước INSERT.
            return case_response(existing, 200, read_versions(db, existing[0]))
        # Bản nháp bắt đầu với kết quả phân tích trống.
        analysis = None
        # Chỉ nút phân tích mới đi vào nhánh này.
        if request.path.endswith("/analyze"):
            # Gọi AI có thể gặp lỗi mạng hoặc lỗi dữ liệu.
            try:
                # Chạy analyze_text trong analyze.py. Khi hàm trả về, đổi kết quả thành chuỗi JSON để lưu.
                analysis = json.dumps(analyze_text(text), ensure_ascii=False)
            # Bắt lỗi cấu hình, HTTP, phản hồi thiếu trường hoặc sai schema.
            except (requests.RequestException, KeyError, IndexError, ValueError, TypeError, ValidationError) as exc:
                # Trả 503 kèm lý do đã lọc để UI hướng dẫn thử lại trước bước ghi SQLite.
                return error(503, "ANALYSIS_UNAVAILABLE", analysis_error_message(exc))
        # Sinh ID riêng cho hồ sơ mới.
        case_id = str(uuid4())
        # INSERT thêm một dòng. Dấu ? là vị trí dành cho các giá trị bên dưới.
        db.execute("INSERT INTO cases (id, owner, route, send_key, text, analysis) VALUES (?, ?, ?, ?, ?, ?)",
                   # Trải params thành owner, route, key rồi thêm tin gốc và kết quả AI.
                   (case_id, *params, text, analysis))
        # Xác nhận ghi dòng mới xuống file DB.
        db.commit()
    # Trả HTTP 201 về fetch. JavaScript tiếp tục đọc JSON để hiển thị.
    return case_response((case_id, text, analysis), 201)


# Chỉ các chi tiết dưới đây được người dùng sửa trong phần này.
EDIT_FIELDS = ("claimed_actor", "requested_action", "amount_vnd", "bank_code", "account_number")


def read_versions(db, case_id):
    # Các dòng trong bảng này bắt đầu từ phiên bản 2.
    return db.execute("SELECT version, details, changed_fields FROM case_versions WHERE case_id=? ORDER BY version",
                      (case_id,)).fetchall()


@app.patch("/api/cases/<case_id>")
def update_case(case_id):
    # Dùng cookie để nhận biết người đang sửa hồ sơ.
    owner = owner_id()
    if not owner:
        return error(401, "SESSION_REQUIRED", "Mở trang chủ để bắt đầu phiên.")
    # expected_version là số phiên bản trên màn hình lúc người dùng bắt đầu sửa.
    body = request.get_json(silent=True)
    if not isinstance(body, dict) or type(body.get("expected_version")) is not int:
        return error(422, "INVALID_INPUT", "Thiếu số phiên bản đang sửa.")
    # Chỉ nhận một tập con các trường cho phép, null nghĩa là chưa rõ giá trị.
    changes = body.get("changes")
    if not isinstance(changes, dict) or not changes or changes.keys() - set(EDIT_FIELDS):
        return error(422, "INVALID_INPUT", "Chọn chi tiết hợp lệ để sửa.")
    for field, value in changes.items():
        # Cho phép xóa giá trị AI đọc sai.
        if value is None:
            continue
        # Dùng giới hạn số nguyên mà JavaScript có thể gửi chính xác.
        if field == "amount_vnd":
            if type(value) is not int or not 0 <= value <= 9007199254740991:
                return error(422, "INVALID_INPUT", "Số tiền VND cần là số nguyên không âm hợp lệ.")
        elif not isinstance(value, str) or not value.strip() or len(value) > 500:
            return error(422, "INVALID_INPUT", "Chi tiết dạng chữ cần dài từ 1 đến 500 ký tự.")
        else:
            changes[field] = value.strip()  # Giữ nguyên các số 0 đầu của số tài khoản.
    with closing(sqlite3.connect(database)) as db:
        # Khóa ghi trước khi đọc để hai tab không thể cùng tạo một phiên bản.
        db.execute("BEGIN IMMEDIATE")
        # Lọc theo cả mã và chủ hồ sơ như GET.
        row = db.execute("SELECT id, text, analysis FROM cases WHERE id=? AND owner=?", (case_id, owner)).fetchone()
        if row is None:
            return error(404, "CASE_NOT_FOUND", "Hồ sơ không khả dụng trong phiên này.")
        # Lấy các lần sửa và kiểm tra phiên bản mà trình duyệt còn đang giữ.
        versions = read_versions(db, case_id)
        version = versions[-1][0] if versions else 1
        if body["expected_version"] != version:
            return error(409, "STALE_VERSION", "Hồ sơ đã có bản mới. Nhấn F5 để xem rồi sửa lại.")
        # Lần sửa đầu lấy dữ liệu từ kết quả AI; những lần sau dùng bản sửa mới nhất.
        previous = json.loads(versions[-1][1]) if versions else json.loads(row[2] or "{}")
        details = {field: previous.get(field) for field in EDIT_FIELDS}
        # Chỉ ghi bản mới nếu có ít nhất một giá trị thay đổi.
        changed = [field for field, value in changes.items() if value != details[field]]
        if changed:
            details.update(changes)  # Ghép phần chỉnh sửa lên bản chi tiết đang có.
            snapshot = (version + 1, json.dumps(details, ensure_ascii=False), json.dumps(changed))
            # Ghi thêm snapshot để bản cũ vẫn mở được từ lịch sử.
            db.execute("INSERT INTO case_versions(case_id, version, details, changed_fields) VALUES (?, ?, ?, ?)",
                       (case_id, *snapshot))
            db.commit()  # Hoàn tất bản sửa trước khi trả thành công.
            versions.append(snapshot)  # Trả đúng phiên bản mà request vừa ghi.
        return case_response(row, 200, versions)


# Sau khi nạp các định nghĩa ở trên, chạy khối này nếu mở trực tiếp app.py.
register_family(app, lambda: database, owner_id, reply, error)  # Dùng file DB hiện hành kể cả lúc test.

if __name__ == "__main__":
    # Chuẩn bị bảng trước khi nhận request đầu tiên.
    init_db()
    # Lắng nghe trên máy này, mặc định cổng 5050. Server local xử lý lần lượt từng request.
    app.run(host="127.0.0.1", port=int(os.getenv("FIRSTMIN_PORT", "5050")), threaded=False)
