"""FirstMin local text-case flow. Start with python backend/app.py."""
import hashlib
import json
import os
import re
import secrets
import sqlite3
from contextlib import closing
from datetime import datetime, timezone
from pathlib import Path
from uuid import UUID, uuid4

import requests
from flask import Flask, jsonify, make_response, render_template, request
from jsonschema import ValidationError

from analyze import analyze_text

app = Flask(__name__)
app.config.update(MAX_CONTENT_LENGTH=64_000, TRUSTED_HOSTS=["127.0.0.1", "localhost"])
database = Path(os.getenv("FIRSTMIN_DB", str(Path(__file__).parent / "data" / "cases.sqlite3")))


def init_db():
    database.parent.mkdir(parents=True, exist_ok=True)
    with closing(sqlite3.connect(database)) as db:
        db.execute("""CREATE TABLE IF NOT EXISTS cases (
            id TEXT PRIMARY KEY, owner TEXT NOT NULL, route TEXT NOT NULL,
            send_key TEXT NOT NULL, text TEXT NOT NULL, analysis TEXT,
            UNIQUE(owner, route, send_key)
        )""")
        db.commit()


def reply(status, **body):
    return jsonify(request_id=str(uuid4()), server_time=datetime.now(timezone.utc).isoformat(), **body), status


def error(status, code, message):
    return reply(status, error={"code": code, "message": message})


def owner_id():
    cookie = request.cookies.get("firstmin_local", "")
    if re.fullmatch(r"[a-f0-9]{64}", cookie):
        return hashlib.sha256(cookie.encode()).hexdigest()


@app.after_request
def private_response(response):
    response.headers["Cache-Control"] = "no-store"
    return response


@app.get("/")
def home():
    response = make_response(render_template("case.html"))
    if not owner_id():
        response.set_cookie("firstmin_local", secrets.token_hex(32), httponly=True,
                            samesite="Strict", max_age=7 * 24 * 3600)
    return response


@app.get("/health")
def health():
    return jsonify(status="ok")


def case_response(row, status):
    case_id, text, analysis = row
    return reply(status, case_id=case_id, case_version=1, source_text=text,
                 state="ANALYZED" if analysis else "DRAFT",
                 analysis=json.loads(analysis) if analysis else None)


@app.get("/api/cases/<case_id>")
def read_case(case_id):
    if not owner_id():
        return error(401, "SESSION_REQUIRED", "Mở trang chủ để bắt đầu phiên.")
    with closing(sqlite3.connect(database)) as db:
        row = db.execute("SELECT id, text, analysis FROM cases WHERE id=? AND owner=?",
                         (case_id, owner_id())).fetchone()
    if row is None:
        return error(404, "CASE_NOT_FOUND", "Hồ sơ không khả dụng trong phiên này.")
    return case_response(row, 200)


@app.post("/api/cases")
@app.post("/api/cases/analyze")
def create_case():
    owner = owner_id()
    if not owner:
        return error(401, "SESSION_REQUIRED", "Mở trang chủ để bắt đầu phiên.")
    body = request.get_json(silent=True)
    if not isinstance(body, dict) or body.get("input_type") != "text":
        return error(422, "INVALID_INPUT", "Cần gửi một tin nhắn dạng text.")
    text = body.get("text")
    if not isinstance(text, str) or not text.strip() or len(text) > 8000:
        return error(422, "INVALID_INPUT", "Nhập từ 1 đến 8.000 ký tự có nội dung.")
    try:
        key = str(UUID(request.headers.get("Idempotency-Key", "")))
    except ValueError:
        return error(422, "INVALID_INPUT", "Thiếu mã UUID cho lần gửi.")
    with closing(sqlite3.connect(database)) as db:
        params = (owner, request.path, key)
        existing = db.execute("SELECT id, text, analysis FROM cases WHERE owner=? AND route=? AND send_key=?",
                              params).fetchone()
        if existing:
            if existing[1] != text:
                return error(409, "KEY_PAYLOAD_CONFLICT", "Mã lần gửi đã dùng cho nội dung khác.")
            return case_response(existing, 200)
        analysis = None
        if request.path.endswith("/analyze"):
            try:
                analysis = json.dumps(analyze_text(text), ensure_ascii=False)
            except (requests.RequestException, KeyError, IndexError, ValueError, TypeError, ValidationError):
                return error(503, "ANALYSIS_UNAVAILABLE", "Chưa phân tích được. Kiểm tra cấu hình Gemini hoặc lưu hồ sơ trước.")
        case_id = str(uuid4())
        db.execute("INSERT INTO cases (id, owner, route, send_key, text, analysis) VALUES (?, ?, ?, ?, ?, ?)",
                   (case_id, *params, text, analysis))
        db.commit()
    return case_response((case_id, text, analysis), 201)


if __name__ == "__main__":
    init_db()
    app.run(host="127.0.0.1", port=int(os.getenv("FIRSTMIN_PORT", "5050")), threaded=False)
