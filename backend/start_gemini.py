"""Khởi động backend local với key nhập kín và model do người dùng chọn."""
import getpass  # Đọc key ngay trong terminal với ký tự được ẩn.
import os  # Truyền key, model và cổng cho backend trong phiên chạy này.
import runpy  # Chạy lại đúng điểm vào app.py sau khi có cấu hình.
import sys  # Kiểm tra terminal có hỗ trợ nhập tương tác.
from pathlib import Path  # Tìm app.py cạnh file này.

import requests  # Gọi API liệt kê model của Google.


def list_models(key):
    # API phân trang. pageToken ở lượt sau đưa ta đến phần tiếp theo.
    params = {"pageSize": 100}
    # Chỉ in tên model để người dùng chọn.
    names = []
    while True:
        # Gửi key trong header HTTPS; câu lệnh và URL chỉ chứa đường dẫn API.
        response = requests.get("https://generativelanguage.googleapis.com/v1beta/models",
                                headers={"x-goog-api-key": key}, params=params, timeout=15)
        # Dừng khi Google trả mã lỗi, tránh hiểu nhầm là danh sách trống.
        response.raise_for_status()
        # Chuyển JSON từ Google thành dữ liệu Python.
        page = response.json()
        for model in page.get("models", []):
            # Backend đang gọi generateContent nên lọc theo đúng phương thức này.
            if "generateContent" in model.get("supportedGenerationMethods", []):
                # analyze.py sẽ tự ghép tiền tố models/ khi tạo URL.
                names.append(model["name"].removeprefix("models/"))
        # Hết trang thì trả danh sách đã sắp tên để dễ tìm trong terminal.
        if not page.get("nextPageToken"):
            return sorted(names)
        # Tiếp tục lấy trang kế tiếp bằng chính key đang dùng.
        params["pageToken"] = page["nextPageToken"]


def model_list_error(response):
    # Luôn giữ mã HTTP, kể cả khi Google trả về HTML hoặc JSON thiếu trường.
    summary = f"Google trả HTTP {response.status_code} khi liệt kê model."
    try:
        # Google thường đặt trạng thái và nguyên nhân chi tiết trong trường error.
        payload = response.json()
    except ValueError:
        return summary  # Phản hồi không phải JSON.
    # Chỉ đọc trường từ một đối tượng JSON đúng dạng.
    error = payload.get("error") if isinstance(payload, dict) else None
    if not isinstance(error, dict):
        return summary  # Vẫn báo mã HTTP nếu thiếu phần mô tả.
    # Dùng lời giải thích cố định để terminal chỉ hiện thông tin có thể chia sẻ.
    reasons = {
        "API_KEY_INVALID": "Sao chép lại toàn bộ giá trị key bằng nút Copy trong AI Studio.",
        "API_KEY_SERVICE_BLOCKED": "Kiểm tra giới hạn API của key cho Generative Language API.",
        "SERVICE_DISABLED": "Kiểm tra Generative Language API trong project sở hữu key.",
    }
    # Google có thể trả nhiều mục details cho cùng một lỗi.
    details = error.get("details")
    for detail in details if isinstance(details, list) else []:
        # Chỉ tra nguyên nhân có kiểu chuỗi trong bảng hướng dẫn.
        reason = detail.get("reason") if isinstance(detail, dict) else None
        if isinstance(reason, str) and reason in reasons:
            return f"{summary} {reason}. {reasons[reason]}"
    # Khi thiếu reason, giữ trạng thái chuẩn để phân biệt lỗi request và quyền.
    status = error.get("status")
    if status in ("INVALID_ARGUMENT", "FAILED_PRECONDITION", "PERMISSION_DENIED", "UNAUTHENTICATED", "RESOURCE_EXHAUSTED"):
        return f"{summary} {status}."
    return summary  # Không in header, key hoặc nội dung phản hồi tự do.


def main():
    # Dùng terminal thật để thao tác nhập kín hoạt động đúng trên Windows.
    if not sys.stdin.isatty():
        raise SystemExit("Hãy chạy lệnh trong Terminal của VS Code.")
    # Tận dụng key đã cấu hình hoặc hỏi kín cho riêng phiên chạy này.
    key = (os.getenv("GEMINI_API_KEY") or getpass.getpass("Dán Gemini API key rồi nhấn Enter (ẩn ký tự): ")).strip()
    if not key:
        raise SystemExit("Bạn chưa nhập key.")
    try:
        # Bước này kiểm tra quyền đọc danh sách model. Tin nhắn chỉ được gửi khi bấm nút.
        names = list_models(key)
    except requests.HTTPError as exc:
        # Hiện nguyên nhân an toàn cho người dùng rồi dừng trước khi chạy Flask.
        raise SystemExit(model_list_error(exc.response)) from None
    except requests.RequestException:
        raise SystemExit("Chưa kết nối được với Google. Kiểm tra mạng rồi chạy lại.") from None
    if not names:
        raise SystemExit("Key này chưa liệt kê được model hỗ trợ generateContent.")
    # Hiện danh sách thực tế của project thay vì cố định một ID dễ lỗi thời.
    print("\n".join(names))
    # Người dùng chép một ID model text hỗ trợ Structured outputs từ danh sách.
    model = input("Nhập ID model Gemini Flash dùng cho văn bản: ").strip()
    if model not in names:
        raise SystemExit("ID chưa khớp danh sách. Hãy chạy lại và chép nguyên tên.")
    # analyze_text đọc hai biến này khi browser gửi POST phân tích.
    os.environ["GEMINI_API_KEY"] = key
    os.environ["GEMINI_MODEL"] = model
    # Dùng cổng 5051 mặc định để chạy song song với bài CRUD trên 5050.
    os.environ.setdefault("FIRSTMIN_PORT", "5051")
    # Khởi động cùng Flask app và cùng SQLite như bài 1.
    runpy.run_path(str(Path(__file__).with_name("app.py")), run_name="__main__")


if __name__ == "__main__":
    main()  # Bắt đầu từ đây khi gõ python backend/start_gemini.py.
