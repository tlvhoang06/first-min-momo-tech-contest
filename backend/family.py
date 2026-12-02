"""Family Shield local: hai tài khoản đối chiếu một bản chụp chi tiết có thời hạn."""
import hashlib  # Chỉ lưu mã băm của token đăng nhập và mã mời.
import json  # SQLite giữ các trường chia sẻ và phản hồi dưới dạng JSON.
import secrets  # Sinh token ngẫu nhiên cho phiên và lời mời.
import sqlite3  # Các thao tác chuyển trạng thái dùng chung DB với hồ sơ.
import time  # Thời hạn được tính bằng giờ server.
from uuid import UUID, uuid4  # ID bất biến cho liên kết và phiếu.

from flask import Blueprint, g, make_response, render_template, request
from werkzeug.security import check_password_hash, generate_password_hash


LABELS = {"claimed_actor": "Người tự xưng", "requested_action": "Hành động", "amount_vnd": "Số tiền (VND)",
          "bank_code": "Ngân hàng", "account_number": "Số tài khoản"}
CHECKS = {"requested_action", "amount_vnd", "bank_code", "account_number"}  # Các trường cần đối chiếu cho MATCHED.
OUTCOMES = {"DENIED": "Tôi không đưa ra yêu cầu này", "MISMATCH": "Chi tiết không khớp",
            "MATCHED": "Tôi đã đối chiếu các chi tiết", "UNCLEAR": "Chưa xác minh được",
            "ADVICE_ONLY": "Góp ý của người hỗ trợ"}


def init_family(db):
    # Các bảng mới được tạo cả khi mở lại file SQLite từ các bài trước.
    db.executescript("""
        CREATE TABLE IF NOT EXISTS family_users (
            name TEXT PRIMARY KEY, password_hash TEXT NOT NULL);
        CREATE TABLE IF NOT EXISTS family_sessions (
            token_hash TEXT PRIMARY KEY, name TEXT NOT NULL, expires INTEGER NOT NULL);
        CREATE TABLE IF NOT EXISTS trusted_links (
            id TEXT PRIMARY KEY, sender TEXT NOT NULL, recipient TEXT NOT NULL, token_hash TEXT UNIQUE,
            expires INTEGER NOT NULL, status TEXT NOT NULL, sender_ok INTEGER DEFAULT 0, recipient_ok INTEGER DEFAULT 0);
        CREATE TABLE IF NOT EXISTS verifications (
            id TEXT PRIMARY KEY, case_id TEXT NOT NULL, version INTEGER NOT NULL, link_id TEXT NOT NULL,
            sender TEXT NOT NULL, recipient TEXT NOT NULL, mode TEXT NOT NULL, snapshot TEXT NOT NULL,
            snapshot_hash TEXT NOT NULL, expires INTEGER NOT NULL, revoked INTEGER DEFAULT 0,
            outcome TEXT, note TEXT, method TEXT, checks TEXT, answered INTEGER, send_key TEXT NOT NULL,
            payload_hash TEXT NOT NULL, UNIQUE(sender, send_key));
    """)


def digest(value):
    return hashlib.sha256(value.encode()).hexdigest()  # So sánh dấu vân tay của chuỗi thay vì lưu token gốc.


def signed_in_name(db):
    token = request.cookies.get("firstmin_family", "")  # Tra token bí mật lấy từ cookie HttpOnly.
    # Tìm tên tài khoản bằng dấu băm và kiểm tra thời điểm hết hạn ở server.
    row = db.execute("SELECT name FROM family_sessions WHERE token_hash=? AND expires>?",
                     (digest(token), time.time())).fetchone()
    return row[0] if row else None  # Phiên hết hạn trở về trạng thái khách.


def register_family(app, db_path, owner_id, reply, error):
    bp = Blueprint("family", __name__)  # Gom các route Family để tái dùng hàm xác định chủ hồ sơ hiện tại.

    @bp.before_request
    # Flask gọi hàm này trước khi chuyển request sang route Family tương ứng.
    def open_request():
        g.db = sqlite3.connect(db_path())  # Mỗi request có một kết nối riêng.
        g.db.row_factory = sqlite3.Row  # Truy cập cột theo tên.
        if request.method == "POST":
            g.body = request.get_json(silent=True)  # Các thao tác ghi chỉ nhận JSON.
            # Loại request sai cấu trúc trước khi mở transaction ghi.
            if not isinstance(g.body, dict):
                return error(422, "INVALID_INPUT", "Cần gửi đối tượng JSON.")
            g.db.execute("BEGIN IMMEDIATE")  # Xếp thứ tự ghi cả với PATCH phiên bản ở app.py.
        g.user = signed_in_name(g.db)  # Danh tính luôn lấy từ phiên đã xác thực.
        # Khách chỉ được mở trang đăng nhập và gửi thông tin xác thực.
        if not g.user and request.endpoint not in ("family.page", "family.login"):
            return error(401, "SESSION_REQUIRED", "Đăng nhập tài khoản Family trước.")

    @bp.teardown_request
    def close_request(exc):
        if "db" in g:
            g.db.close()  # Thao tác thất bại trước commit tự được rollback.

    def own_links():
        # Chỉ lấy các cột được phép hiện cho hai bên của liên kết.
        return g.db.execute("SELECT id,sender,recipient,status,sender_ok,recipient_ok,expires FROM trusted_links "
                            "WHERE sender=? OR recipient=? ORDER BY rowid DESC", (g.user, g.user)).fetchall()

    def ticket(ticket_id):
        # Chỉ hai bên nhìn được snapshot. Phiên bản hiện hành và trạng thái link quyết định hiệu lực lúc đọc.
        return g.db.execute("""SELECT v.*, t.status AS link_status,
            COALESCE((SELECT MAX(version) FROM case_versions WHERE case_id=v.case_id),1) AS current_version
            FROM verifications v JOIN trusted_links t ON t.id=v.link_id
            WHERE v.id=? AND (v.sender=? OR v.recipient=?)""", (ticket_id, g.user, g.user)).fetchone()

    def view(row):
        # Giữ outcome lịch sử kể cả sau khi phiếu hết hiệu lực.
        validity = "RESPONDED" if row["outcome"] else "PENDING"
        # Thu hồi link hoặc thu hồi riêng phiếu đều làm mất hiệu lực.
        if row["revoked"] or row["link_status"] != "ACTIVE":
            validity = "REVOKED"
        # So phiên bản của snapshot với bản hiện hành trong bảng case_versions.
        elif row["version"] != row["current_version"]:
            validity = "SUPERSEDED"
        # Tính cả thời điểm đúng bằng hạn cuối là hết hạn.
        elif time.time() >= row["expires"]:
            validity = "EXPIRED"
        # Không trả hồ sơ gốc hoặc danh tính cookie chủ hồ sơ cho người nhận.
        return dict(id=row["id"], case_version=row["version"], sender=row["sender"], recipient=row["recipient"],
                    mode=row["mode"], snapshot=json.loads(row["snapshot"]), validity=validity,
                    outcome=row["outcome"], note=row["note"], independent_check_method=row["method"],
                    checked_fields=json.loads(row["checks"] or "[]"), answered_at=row["answered"], expires_at=row["expires"])

    def case_details(case_id):
        # Chủ phiên local mới được đọc phần nguồn để lập phiếu.
        row = g.db.execute("SELECT analysis,text FROM cases WHERE id=? AND owner=?", (case_id, owner_id())).fetchone()
        if row is None:
            return None
        # Đọc bản sửa mới nhất để hai bên đối chiếu đúng chi tiết.
        last = g.db.execute("SELECT version,details FROM case_versions WHERE case_id=? ORDER BY version DESC LIMIT 1",
                            (case_id,)).fetchone()
        data = json.loads(last["details"] if last else row["analysis"] or "{}")  # Lấy chi tiết đã sửa nếu có.
        return {"version": last["version"] if last else 1, "details": {k: data.get(k) for k in LABELS}, "text": row["text"]}

    @bp.get("/family")
    def page():
        case_id = request.args.get("case", "")  # Link từ trang hồ sơ mang theo ID.
        # Chỉ chủ hồ sơ xem được phần xem trước này.
        case = case_details(case_id) if g.user and case_id else None
        links = own_links() if g.user else []
        # Hộp phiếu có cả chiều gửi lẫn chiều nhận của đúng tài khoản.
        ids = g.db.execute("SELECT id FROM verifications WHERE sender=? OR recipient=? ORDER BY rowid DESC",
                           (g.user, g.user)).fetchall() if g.user else []
        # Truyền trạng thái và nhãn tiếng Việt vào trang HTML.
        return render_template("family.html", user=g.user, case_id=case_id, case=case, links=links,
                               tickets=[view(ticket(r["id"])) for r in ids], labels=LABELS, outcomes=OUTCOMES)

    @bp.post("/api/family/session")
    def login():
        name = g.body.get("name")  # Dùng tên tài khoản đã chuẩn hóa để chọn người thân.
        password = g.body.get("password")
        if not isinstance(name, str) or not 1 <= len(name.strip()) <= 60 or not isinstance(password, str) or not 8 <= len(password) <= 128:
            return error(422, "INVALID_INPUT", "Tên cần 1–60 ký tự và mật khẩu cần 8–128 ký tự.")
        # Chuẩn hóa tên giống nhau ở các bước tạo tài khoản, đăng nhập và tìm người nhận.
        name = name.strip().casefold()
        # Chỉ đọc bản băm mật khẩu để xác minh tài khoản.
        user = g.db.execute("SELECT password_hash FROM family_users WHERE name=?", (name,)).fetchone()
        if g.body.get("action") == "register":
            if user:
                return error(409, "NAME_TAKEN", "Tên tài khoản đã được dùng.")
            # Tạo tài khoản mới bằng hash mật khẩu của Werkzeug.
            g.db.execute("INSERT INTO family_users VALUES(?,?)", (name, generate_password_hash(password)))
        # Khi đăng nhập, kiểm tra mật khẩu ở server trước khi cấp cookie.
        elif g.body.get("action") != "login" or not user or not check_password_hash(user[0], password):
            return error(401, "LOGIN_FAILED", "Kiểm tra lại tên và mật khẩu.")
        if g.user:
            return error(409, "SIGNED_IN", "Đăng xuất trước khi đổi tài khoản.")
        guest = owner_id()  # Gắn các hồ sơ của chính phiên khách vào tài khoản vừa xác thực.
        if guest and not guest.startswith("family:"):
            # Đổi chủ sở hữu các hồ sơ khách của chính trình duyệt hiện tại.
            g.db.execute("UPDATE cases SET owner=? WHERE owner=?", ("family:" + name, guest))
        token = secrets.token_urlsafe(32)  # Cookie ngẫu nhiên tách biệt cho từng lần đăng nhập.
        # Lưu dấu băm session và thời hạn một ngày vào SQLite.
        g.db.execute("INSERT INTO family_sessions VALUES(?,?,?)", (digest(token), name, int(time.time()) + 86400))
        g.db.commit()
        # Trả tên cho giao diện, gửi bí mật đăng nhập qua Set-Cookie.
        response = make_response(*reply(200, name=name))
        response.set_cookie("firstmin_family", token, httponly=True, samesite="Strict", max_age=86400)
        return response

    @bp.post("/api/family/logout")
    def logout():
        # Xóa bản ghi session để một bản sao cookie cũ cũng hết hiệu lực.
        g.db.execute("DELETE FROM family_sessions WHERE token_hash=?", (digest(request.cookies["firstmin_family"]),))
        g.db.commit()  # Mất hiệu lực tại server ngay cả nếu trình duyệt còn cookie.
        response = make_response(*reply(200, state="SIGNED_OUT"))
        response.delete_cookie("firstmin_family")
        response.delete_cookie("firstmin_local")  # Phiên khách sau đăng xuất bắt đầu lại từ trang chính.
        return response

    @bp.get("/api/trusted-links")
    def list_links():
        # Trả danh sách liên kết đã lọc theo người đang đăng nhập.
        return reply(200, links=[dict(link) for link in own_links()])

    @bp.post("/api/trusted-links")
    def link():
        action = g.body.get("action")
        if action == "invite":
            name = g.body.get("recipient")
            name = name.strip().casefold() if isinstance(name, str) else ""
            # Chỉ gửi cho người dùng khác đã có tài khoản local.
            if name == g.user or not g.db.execute("SELECT 1 FROM family_users WHERE name=?", (name,)).fetchone():
                return error(422, "INVALID_RECIPIENT", "Chọn một tài khoản người thân đã đăng ký.")
            code = secrets.token_urlsafe(16)  # Gửi mã tới đúng người qua kênh quen thuộc.
            link_id = str(uuid4())
            # Ràng buộc người nhận với lời mời ngay lúc tạo.
            g.db.execute("INSERT INTO trusted_links(id,sender,recipient,token_hash,expires,status) VALUES(?,?,?,?,?,?)",
                         (link_id, g.user, name, digest(code), int(time.time()) + 1800, "INVITED"))
            g.db.commit()
            # Mã gốc chỉ xuất hiện ở phản hồi tạo mời để chuyển qua kênh quen thuộc.
            return reply(201, id=link_id, invite_code=code, status="INVITED")
        if action == "accept":
            code = g.body.get("code")
            # Chỉ người nhận đã chỉ định mới dùng được mã hợp lệ.
            row = g.db.execute("SELECT * FROM trusted_links WHERE token_hash=? AND recipient=?",
                               (digest(code) if isinstance(code, str) else "", g.user)).fetchone()
            if not row or time.time() >= row["expires"] or row["status"] != "INVITED":
                return error(409, "INVALID_INVITE", "Mã mời sai, đã dùng hoặc hết hạn.")
            # Xóa hash sau khi nhận lời để mã mất hiệu lực ngay.
            g.db.execute("UPDATE trusted_links SET status='ACCEPTED',token_hash=NULL WHERE id=?", (row["id"],))
        else:
            link_id = g.body.get("id")
            # Tìm liên kết trong phạm vi hai bên trước khi thao tác.
            row = next((r for r in own_links() if r["id"] == link_id), None)
            if not row:
                return error(404, "LINK_NOT_FOUND", "Liên kết không khả dụng.")
            if action == "revoke":
                # Một bên có thể chấm dứt liên kết và vô hiệu mọi phiếu phụ thuộc.
                g.db.execute("UPDATE trusted_links SET status='REVOKED',token_hash=NULL WHERE id=?", (link_id,))
            elif action == "confirm" and row["status"] in ("ACCEPTED", "ACTIVE"):
                # Hai cột xác nhận tương ứng hai tài khoản; chỉ mở link sau khi đủ hai bên.
                column = "sender_ok" if row["sender"] == g.user else "recipient_ok"
                g.db.execute(f"UPDATE trusted_links SET {column}=1 WHERE id=?", (link_id,))
                g.db.execute("UPDATE trusted_links SET status='ACTIVE' WHERE id=? AND sender_ok=1 AND recipient_ok=1", (link_id,))
            else:
                return error(409, "LINK_CONFLICT", "Liên kết chưa thể thực hiện thao tác này.")
        # Đọc trạng thái sau khi cập nhật để trả cho người thao tác.
        status = g.db.execute("SELECT status FROM trusted_links WHERE id=?", (row["id"],)).fetchone()[0]
        g.db.commit()  # Lưu chuyển trạng thái trước khi cập nhật UI.
        return reply(200, id=row["id"], status=status)

    @bp.post("/api/verifications")
    def send():
        body = g.body
        try:
            key = str(UUID(request.headers.get("Idempotency-Key", "")))  # Nhận diện lần gửi lại.
        except ValueError:
            return error(422, "INVALID_KEY", "Thiếu mã lần gửi.")
        # Băm request để phân biệt thử lại với việc tái sử dụng key cho nội dung khác.
        signature = digest(json.dumps(body, sort_keys=True, ensure_ascii=False))
        # Tra lần gửi trong phạm vi tài khoản đăng nhập.
        sent = g.db.execute("SELECT id,payload_hash FROM verifications WHERE sender=? AND send_key=?", (g.user, key)).fetchone()
        if sent:
            if sent["payload_hash"] != signature:
                return error(409, "KEY_PAYLOAD_CONFLICT", "Mã gửi đã dùng cho một nội dung khác.")
            return reply(200, verification=view(ticket(sent["id"])))
        case_id = body.get("case_id")
        case = case_details(case_id) if isinstance(case_id, str) else None
        if not case:
            return error(404, "CASE_NOT_FOUND", "Phiên này không sở hữu hồ sơ.")
        # Khi tab đang xem phiên bản cũ, yêu cầu người gửi xem trước lần nữa.
        if type(body.get("case_version")) is not int or body["case_version"] != case["version"]:
            return error(409, "STALE_VERSION", "Hồ sơ đã thay đổi. Tải lại để xem bản mới.")
        # Chỉ lấy link ACTIVE thuộc tài khoản hiện tại.
        link = next((r for r in own_links() if r["id"] == body.get("link_id") and r["status"] == "ACTIVE"), None)
        if not link:
            return error(409, "INACTIVE_LINK", "Chọn một liên kết còn hoạt động.")
        # Danh tính bên nhận lấy từ DB, người gửi không thể gõ một ID tùy ý để chuyển phiếu.
        recipient = link["recipient"] if link["sender"] == g.user else link["sender"]
        fields = body.get("shared_fields")
        # Lọc tên các trường được quyền chia sẻ trước khi sao chép từ hồ sơ.
        if not isinstance(fields, list) or not fields or any(not isinstance(k,str) or k not in LABELS for k in fields):
            return error(422, "INVALID_FIELDS", "Chọn các chi tiết muốn chia sẻ.")
        # Chỉ chép những chi tiết có trong bản xem trước; không gửi toàn văn hoặc output AI.
        snapshot = {field: case["details"][field] for field in fields}
        excerpt = body.get("excerpt", "")
        # Kiểm tra câu trích có nguồn trước khi gửi.
        if not isinstance(excerpt, str) or len(excerpt) > 500 or excerpt not in case["text"]:
            return error(422, "INVALID_EXCERPT", "Trích đoạn phải khớp tin gốc và tối đa 500 ký tự.")
        if excerpt:
            snapshot["excerpt"] = excerpt
        # Gắn vai theo người mà chủ hồ sơ chỉ định trong lần gửi này.
        mode = "CLAIMED_PERSON" if body.get("claimed_person") == recipient else "SUPPORTER"
        encoded = json.dumps(snapshot, sort_keys=True, ensure_ascii=False)
        ident = str(uuid4())  # Mỗi phiếu có một snapshot bất biến và một người nhận.
        # Ghi snapshot và thời điểm hết hạn trong cùng transaction đã kiểm tra link/version.
        g.db.execute("""INSERT INTO verifications(id,case_id,version,link_id,sender,recipient,mode,snapshot,snapshot_hash,
                      expires,send_key,payload_hash) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)""",
                     (ident,case_id,case["version"],link["id"],g.user,recipient,mode,encoded,digest(encoded),
                      int(time.time())+1800,key,signature))
        g.db.commit()
        # Trả đúng snapshot vừa ghi để giao diện và API dùng cùng dữ liệu.
        return reply(201, verification=view(ticket(ident)))

    @bp.get("/api/verifications")
    def inbox():
        # Truy vấn các ID phiếu trong phạm vi hai phía trước khi dựng JSON.
        rows = g.db.execute("SELECT id FROM verifications WHERE sender=? OR recipient=? ORDER BY rowid DESC", (g.user,g.user))
        return reply(200, verifications=[view(ticket(r["id"])) for r in rows])

    @bp.get("/api/verifications/<ident>")
    def read(ident):
        row = ticket(ident)  # URL chỉ xác định phiếu, session quyết định quyền.
        return reply(200, verification=view(row)) if row else error(404, "NOT_FOUND", "Phiếu không khả dụng.")

    @bp.post("/api/verifications/<ident>/revoke")
    def revoke(ident):
        row = ticket(ident)
        # Chỉ chủ gửi mới có quyền thu hồi một phiếu.
        if not row or row["sender"] != g.user:
            return error(404, "NOT_FOUND", "Phiếu không khả dụng.")
        # Đánh dấu thu hồi để lời phản hồi cũ còn tra cứu được.
        g.db.execute("UPDATE verifications SET revoked=1 WHERE id=?", (ident,))
        g.db.commit()
        return reply(200, verification=view(ticket(ident)))

    @bp.post("/api/verifications/<ident>/response")
    def respond(ident):
        row = ticket(ident)
        # Chặn cả người gửi nếu họ thử phản hồi thay người nhận.
        if not row or row["recipient"] != g.user:
            return error(404, "NOT_FOUND", "Chỉ người nhận được phản hồi.")
        data = view(row)  # Kiểm tra phiên bản, hạn dùng và link ngay trong transaction.
        outcome, note = g.body.get("outcome"), g.body.get("note", "")
        method, checks = g.body.get("independent_check_method", ""), g.body.get("checked_fields", [])
        # Kiểm tra kiểu và kích thước dữ liệu trước khi xử lý outcome.
        if not all(isinstance(x,str) and len(x)<=500 for x in (outcome,note,method)) or not isinstance(checks,list) or any(not isinstance(k,str) or k not in LABELS for k in checks):
            return error(422, "INVALID_RESPONSE", "Kiểm tra nội dung phản hồi.")
        if data["validity"] == "RESPONDED" and (outcome,note,method,checks)==(row["outcome"],row["note"],row["method"],data["checked_fields"]):
            return reply(200, verification=data)  # Thử lại đúng phản hồi đã lưu.
        # Từ chối phản hồi mới sau khi phiếu hết hạn, đổi phiên bản hoặc đã đóng.
        if data["validity"] != "PENDING":
            return error(410 if data["validity"]=="EXPIRED" else 409, data["validity"], "Phiếu đã đổi hiệu lực. Hãy tải lại.")
        # Tính tập lựa chọn ngay trên server để UI và người gọi API có cùng quyền.
        allowed = ("DENIED","MISMATCH","MATCHED","UNCLEAR") if row["mode"]=="CLAIMED_PERSON" else ("ADVICE_ONLY","UNCLEAR")
        if outcome not in allowed:
            return error(422, "INVALID_OUTCOME", "Phản hồi không thuộc vai trên phiếu.")
        # Với xác nhận tích cực, chính snapshot phải chứa bốn chi tiết được người thân đối chiếu.
        if outcome=="MATCHED" and (not method.strip() or not note.strip() or not CHECKS.issubset(checks) or
                                   any(data["snapshot"].get(k) in (None,"") for k in CHECKS)):
            return error(422, "INCOMPLETE_CHECK", "Cần ghi cách đối chiếu, ghi chú và kiểm đủ hành động, tiền, ngân hàng, tài khoản.")
        # Lưu lời khai, thời điểm và trường đã đối chiếu vào đúng phiếu.
        g.db.execute("UPDATE verifications SET outcome=?,note=?,method=?,checks=?,answered=? WHERE id=?",
                     (outcome,note,method,json.dumps(checks),int(time.time()),ident))
        g.db.commit()  # Ghi đúng một phản hồi cho phiếu đang chờ.
        return reply(200, verification=view(ticket(ident)))

    app.register_blueprint(bp)  # Gắn module Family vào cả hai cách khởi động Flask.
