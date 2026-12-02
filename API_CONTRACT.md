# API Contract — FirstMin (Chặn lừa đảo từ phút đầu)

## API của bản Next.js dùng để triển khai

Trang web gọi `POST /api/check` cùng origin, gửi JSON và `Authorization: Bearer <access_token>` lấy từ Supabase Auth. Trường `op` chọn nghiệp vụ. Server xác định chủ hồ sơ từ token. Với thao tác đọc, vẫn dùng POST vì giao diện gửi tên nghiệp vụ và bộ lọc trong JSON. Mục V2 và V1 phía dưới mô tả các nguyên mẫu trước.

| op | Dữ liệu ngoài op | Kết quả thành công |
|---|---|---|
| analyze | key UUID, source hoặc image gồm mimeType và data base64 | 201 gồm id khi vừa lưu, 200 cùng id khi gửi lại |
| draft, read, recent | draft cần key và source, read cần id, recent không cần tham số | Hồ sơ, hoặc danh sách tối đa 10 hồ sơ của chủ |
| history, edit, image, delete | id. edit cần version và details. delete cần version | Danh sách phiên bản, hồ sơ cập nhật, ảnh riêng dạng src hoặc deleted |
| invite, accept, confirm, list, links, unlink | accept/confirm cần code, unlink cần id liên kết | Mã mời hoặc trạng thái, danh sách lời mời hoặc liên kết |
| share, inbox, respond, revoke | share cần id hồ sơ, version, link, fields, claimed và key. respond cần id phiếu và outcome, MATCHED cần cả checks, method, note. revoke cần id phiếu | Phiếu chứa snapshot, danh sách có validity, phản hồi hoặc revoked |
| report, withdraw, match | id hồ sơ. report cần consent bằng true | reported hoặc active và reported |
| review, publish, retract | review dùng phiên Ops. publish/retract cần mechanism và revision | Danh sách nhóm nguồn hoặc trạng thái duyệt |

Ví dụ gửi `{"op":"analyze","key":"35b4d81e-54a4-4add-a87e-fbdd5eab8a07","source":"Mẹ chuyển giúp con 20 triệu ngay nhé."}`. Sau khi nhận id, gửi `{"op":"read","id":"<id vừa nhận>"}` bằng cùng phiên. Kết quả có source, analysis, details và version. Bản nháp có analysis bằng null.

Lỗi trả JSON có trường error. 401 yêu cầu phiên mới, 403 thiếu quyền, 409 xung đột, 413 ảnh quá lớn, 422 dữ liệu không hợp lệ, 429 chạm trần của ứng dụng, 503 thiếu dịch vụ hoặc AI không trả được kết quả dùng được. Lỗi upstream có thể kèm mã Gemini trong thông báo. `GET /api/health` chỉ kiểm sự hiện diện của cấu hình. [Cách lần theo request và nghiệm thu](Doc/09-Ban-nop-Nextjs-Supabase.md)

## V2 · Hồ sơ phân tích văn bản (UC-01)

**Trạng thái:** Bản local có trang thử cùng origin, dùng phiên cookie riêng và SQLite. Nó hỗ trợ tạo bản nháp qua `POST /api/cases`, gọi Gemini khi được cấu hình qua `POST /api/cases/analyze` và mở lại qua GET. Khi đọc bản nháp, `state=DRAFT` và `analysis=null`. Phần Bearer/Supabase bên dưới là giao ước cho bản tích hợp online. Frontend Next.js hiện dùng v1. [Chạy thử local](Doc/01-Chay-luong-core.md) · [Bàn giao Dev B](Doc/Ban-giao-Dev-B.md).

### Tạo hồ sơ qua `POST /api/cases/analyze`

Client gửi `Content-Type: application/json`, `Authorization: Bearer <access_token>` của phiên Supabase (kể cả phiên đăng nhập ẩn danh) và `Idempotency-Key: <uuid>`. Tạo key khi người dùng gửi nội dung mới. Dùng lại key nếu phải gửi lại cùng thao tác do mất kết nối. Server xác định người dùng và workspace từ phiên.

```json
{
  "input_type": "text",
  "text": "Mẹ chuyển giúp con 20 triệu, đừng gọi lại."
}
```

Ví dụ kết quả `201 Created` sau khi lưu thành công. Ví dụ dùng dữ liệu giả lập.

```json
{
  "request_id": "req_demo_01",
  "server_time": "2026-12-01T09:00:00+07:00",
  "case_id": "case_demo_01",
  "case_version": 1,
  "state": "ANALYZED",
  "analysis": {
    "request_summary": "Người tự xưng là con nhờ mẹ chuyển 20 triệu đồng và dặn đừng gọi lại.",
    "claimed_actor": "con",
    "requested_action": "chuyển tiền",
    "amount_vnd": 20000000,
    "bank_code": null,
    "account_number": null,
    "signal_status": "CONCERN",
    "data_status": "INCOMPLETE",
    "evidence": [
      {
        "source_id": "input_text",
        "quote": "đừng gọi lại",
        "claim": "Người gửi yêu cầu mẹ tránh gọi lại.",
        "reason": "Lời dặn này cản trở việc đối chiếu yêu cầu chuyển tiền qua cuộc gọi."
      }
    ],
    "next_action": "Gọi cho con qua số mẹ đã lưu để hỏi có đúng con vừa nhờ chuyển tiền hay không.",
    "clarifying_question": null,
    "possible_next_step": null
  }
}
```

| Trường | Ý nghĩa cho frontend |
|---|---|
| `case_id`, `case_version` | ID là chuỗi bất biến do server cấp. Version là số nguyên bắt đầu từ 1 và xác định nội dung đã được xem. |
| `signal_status` | `CONCERN` khi có dấu hiệu dựa trên bằng chứng, `NO_CLEAR_SIGNAL` khi chưa thấy dấu hiệu cụ thể trong nội dung. |
| `data_status` | `SUFFICIENT` hoặc `INCOMPLETE` theo chi tiết cần đối chiếu. Hiển thị độc lập với dấu hiệu rủi ro. |
| Chi tiết yêu cầu | Các trường trích xuất chưa rõ nhận `null`. `amount_vnd` là số nguyên hoặc null. `account_number` là chuỗi hoặc null để giữ số 0 đầu. |
| `evidence` | Mảng tối đa ba mục. Trong luồng text, `source_id=input_text` chỉ văn bản nguồn của chính phiên bản hồ sơ này. Server kiểm tra câu trích có trong nguồn. |
| Hướng dẫn | Hiện `next_action` trước. Hai trường tùy chọn `clarifying_question` và `possible_next_step` là chuỗi hoặc null. |

### Đọc lại qua `GET /api/cases/{case_id}`

Dùng cùng cơ chế xác thực. Thành công trả `200 OK` với cấu trúc trên, phiên bản hiện hành và kết quả đã lưu. `request_id` và `server_time` thuộc lượt đọc mới. Server kiểm tra quyền chủ hồ sơ và workspace trước khi trả dữ liệu. Kết quả đối chiếu cảnh báo cộng đồng sẽ có contract riêng khi triển khai matcher.

### Sửa chi tiết hồ sơ qua `PATCH /api/cases/{case_id}` (UC-02, local)

Chủ phiên gửi ví dụ `{"expected_version":1,"changes":{"amount_vnd":2000000}}`. Các trường có thể sửa gồm `claimed_actor`, `requested_action`, `amount_vnd`, `bank_code`, `account_number`. Dùng `null` khi chưa rõ. Số tiền là số nguyên không âm trong khoảng số nguyên an toàn của JavaScript. Số tài khoản là chuỗi.

POST, GET và PATCH trả thêm `details` (giá trị hiện hành) và `history` (danh sách snapshot từ cũ đến mới). Ví dụ sau lần sửa đầu: `case_version=2`, `details.amount_vnd=2000000`; bản 2 trong history có `changed_fields=["amount_vnd"]`, tức trường do người dùng sửa. `analysis` và `source_text` là kết quả AI và tin nguồn ban đầu. Bản nháp cũng có thể điền các chi tiết thủ công.

PATCH thành công trả 200. Giá trị giống bản đang xem giữ nguyên version. Sai phiên bản trả 409 `STALE_VERSION` và UI yêu cầu F5; thiếu phiên trả 401, sai chủ hoặc sai ID trả 404, dữ liệu sai trả 422.

### Lỗi và gửi lại

Ví dụ lỗi khi gửi văn bản trống, HTTP `422`:

```json
{
  "request_id": "req_demo_02",
  "server_time": "2026-12-01T09:01:00+07:00",
  "error": { "code": "INVALID_INPUT", "message": "Hãy nhập nội dung cần kiểm tra.", "field": "text" }
}
```

| HTTP | `error.code` | Hành vi frontend |
|---|---|---|
| 401 | `SESSION_REQUIRED` | Khôi phục phiên hợp lệ. |
| 404 | `CASE_NOT_FOUND` | Hiện hồ sơ không khả dụng, kể cả khi hồ sơ thuộc người khác. |
| 409 | `KEY_PAYLOAD_CONFLICT` | Key đã dùng cho nội dung khác. Tạo key mới khi người dùng xác nhận gửi nội dung đã sửa. |
| 422 | `INVALID_INPUT` | Hiện lỗi tại trường liên quan. |
| 429 | `RATE_LIMITED` | Giữ bản nhập và cho thử lại sau. |
| 503 | `ANALYSIS_UNAVAILABLE` | Giữ bản nhập, hiển thị `error.message` và cho thử lại. Thông báo local phân biệt thiếu cấu hình, HTTP phía Gemini, kết nối và lỗi kiểm tra đầu ra. |

Server giới hạn key theo người dùng, workspace và route. Cùng key và payload chỉ tạo tối đa một hồ sơ, kể cả khi hai request đến đồng thời. Nếu lần trước thành công, trả lại kết quả đã ghi. Nếu AI lỗi tạm thời, cùng key được thử lại trên cùng thao tác.

## V2 · Family Shield local (UC-03–06)

Family dùng cookie HttpOnly do Flask cấp khi đăng nhập. Mở `/family` để quản lý liên kết và hộp phiếu. Mở `/family?case={case_id}` từ hồ sơ để xem trước phần chia sẻ. Tên tài khoản được trim và casefold. Tài khoản bền qua lần khởi động lại; phiên tài khoản hết hạn sau 24 giờ. Một DB local là một môi trường.

| Route | Request / kết quả chính |
|---|---|
| POST /api/family/session | `{action:"register" hoặc "login",name,password}`. 200 và cookie. Đăng nhập từ khách chuyển hồ sơ của chính cookie khách sang tài khoản. |
| POST /api/family/logout | `{}`. Hủy session tại server. |
| GET /api/trusted-links | `links[]` của tài khoản hiện tại. |
| POST /api/trusted-links | `{"action":"invite","recipient":"minh"}` → 201 với `id,invite_code,status`. Accept dùng `action:"accept",code`; confirm và revoke dùng `action,id`. Mã mời 30 phút, một lần, đúng tài khoản nhận. Hai phía confirm mới ACTIVE. |
| POST /api/verifications | Header `Idempotency-Key` là UUID. Body ví dụ bên dưới. 201 với `verification`; retry cùng thao tác trả 200, key cũ khác payload trả 409. |
| GET /api/verifications | `verifications[]` gồm phiếu đã gửi và nhận. |
| GET /api/verifications/{id} | `verification` của sender/recipient; phiên thứ ba nhận 404. |
| POST /api/verifications/{id}/response | `{"outcome":"DENIED","note":"Mẹ gọi đúng số của con nhé"}`. Phản hồi trùng hoàn toàn trên phiếu còn RESPONDED trả lại dữ liệu đã ghi. |
| POST /api/verifications/{id}/revoke | Chủ gửi `{}`. Server trả hiệu lực REVOKED; dữ liệu trả lời trước đó còn trong lịch sử. |

Ví dụ gửi phiếu sau khi có link ACTIVE:

```json
{
  "case_id": "id-ho-so",
  "case_version": 2,
  "link_id": "id-lien-ket",
  "claimed_person": "minh",
  "shared_fields": ["requested_action", "amount_vnd"],
  "excerpt": ""
}
```

Server xác định recipient từ đầu còn lại của link. Khi người gửi chỉ định chính tài khoản đó ở `claimed_person`, mode là `CLAIMED_PERSON`; còn lại là `SUPPORTER`. Excerpt phải trùng tin nguồn, tối đa 500 ký tự. Mỗi phiếu trả `id,case_version,sender,recipient,mode,snapshot,validity,outcome,note,checked_fields,independent_check_method,answered_at,expires_at`. Hai trường thời gian là Unix seconds; `answered_at` có thể null. `server_time` trong envelope theo ISO 8601.

Outcome cho CLAIMED_PERSON gồm DENIED/MISMATCH/MATCHED/UNCLEAR. SUPPORTER dùng ADVICE_ONLY/UNCLEAR. PATCH hồ sơ sang bản mới làm hiệu lực phiếu cũ thành SUPERSEDED khi đọc/trả lời. TTL hết trả 410; xung đột version/phiếu đã đóng trả 409; sai outcome hoặc thiếu bằng chứng cho MATCHED trả 422. Lý do và cách tự test nằm trong [Bài 4](Doc/04-Family-Shield.md).

## V1 · Contract mà frontend hiện tham chiếu

Khi bật gọi API thật trong client v1, frontend dùng `NEXT_PUBLIC_API_BASE_URL` với các route bên dưới. Các ví dụ v1 cũng phục vụ chế độ mock trong quá trình chuyển sang v2.

---

## 1. `POST /api/analyze` — Phân tích nội dung nghi ngờ (Phút Thứ 1)

### Request (`application/json`)
```json
{
  "input_type": "text" | "image" | "link" | "mixed",
  "text": "string (optional — nội dung tin nhắn dán vào)",
  "url": "string (optional — đường link nghi vấn)",
  "image_base64": "string (optional — data:image/...;base64,...)",
  "demo_case_id": "string (optional — id kịch bản mẫu nếu dùng demo)"
}
```

### Response (`200 OK`)
```json
{
  "analysis_id": "anl_20261127_001",
  "risk_level": "SAFE" | "VERIFY" | "DANGER",
  "matched_verified_campaign": {
    "id": "CMP-2026-004",
    "title": "Giả danh Công an phường yêu cầu cập nhật VNeID",
    "verified_warning": "Cảnh báo từ đội vận hành: Nhiều người đã nhận tin nhắn cùng tên miền dichvucong-vneid.vip. Tuyệt đối không bấm link hay cài file .apk.",
    "report_count": 37,
    "verified_at": "2026-11-27T14:20:00+07:00"
  },
  "suspected_scenario": {
    "group": "Giả danh cơ quan, tổ chức",
    "name": "Giả danh Công an phường yêu cầu cập nhật định danh VNeID"
  },
  "kill_chain_stage": 3,
  "psychological_tactics": [
    "GIẢ_QUYỀN_LỰC",
    "GẤP_GÁP_GIẢ",
    "CÔ_LẬP_BÍ_MẬT"
  ],
  "next_move_prediction": "Kẻ gian sắp gửi file cài đặt (.apk) giả mạo Dịch vụ công hoặc yêu cầu giữ máy gọi video, không cho nói với người thân rồi đòi đọc mã OTP / chuyển tiền 'xác minh tài khoản'.",
  "original_transcript": "Đoạn hội thoại gốc hoặc nội dung trích xuất từ ảnh chụp...",
  "highlighted_evidence": [
    {
      "quote": "nếu không cập nhật trong 2 giờ sẽ bị khóa tài khoản",
      "reason": "Tạo áp lực thời gian gấp gáp để nạn nhân không kịp suy nghĩ"
    }
  ],
  "forensics_flags": [
    {
      "type": "LOOKALIKE_DOMAIN" | "CALL_FORWARD_CODE" | "MALICIOUS_QR" | "FAKE_DOCUMENT" | "PROMPT_INJECTION_ATTEMPT",
      "label": "Tên miền nhái cơ quan nhà nước",
      "detail": "dichvucong-vneid.vip không thuộc tên miền .gov.vn chính thức"
    }
  ],
  "extracted_entities": {
    "phones": ["0909123456"],
    "domains": ["dichvucong-vneid.vip"],
    "bank_accounts": [],
    "suspicious_codes": []
  },
  "action_checklist": [
    "Tuyệt đối KHÔNG bấm link và KHÔNG cài ứng dụng ngoài App Store / Google Play.",
    "Cúp máy hoặc ngừng nhắn tin; gọi trực tiếp công an phường hoặc hỏi con cháu.",
    "Bấm nút 'Gửi cho Con kiểm chứng' bên dưới nếu bác vẫn còn lo lắng."
  ],
  "voice_coach_script_vi": "Bác bình tĩnh nhé, đây là dấu hiệu lừa đảo giả danh công an rất phổ biến..."
}
```
*(Nếu chưa trùng chiến dịch đã duyệt, `matched_verified_campaign` trả về `null`. Nếu `risk_level === "SAFE"`, `kill_chain_stage` trả về `0` và `suspected_scenario` có thể `null`.)*

---

## 2. `POST /api/reports` — Gửi báo cáo ẩn danh về FraudOps Workspace

### Request (`application/json`)
```json
{
  "analysis_id": "anl_20261127_001",
  "raw_content": "string",
  "suspected_scenario_name": "string",
  "kill_chain_stage": 3,
  "extracted_entities": {
    "phones": ["0909123456"],
    "domains": ["dichvucong-vneid.vip"],
    "bank_accounts": [],
    "suspicious_codes": []
  }
}
```

### Response (`201 Created`)
```json
{
  "report_id": "rep_8821",
  "campaign_id": "CMP-2026-004",
  "campaign_status": "PENDING" | "VERIFIED",
  "message": "Đã ghi nhận báo cáo ẩn danh và gom vào chiến dịch để đội vận hành xử lý."
}
```

---

## 3. `POST /api/family/alert` — Gửi Thẻ Rủi Ro / Tạm giữ giao dịch sang Người bảo hộ

### Request (`application/json`)
```json
{
  "alert_type": "SCAM_CHECK_SHARE" | "HIGH_RISK_TRANSFER",
  "sender_label": "Mẹ (Cô Lan)",
  "guardian_label": "Con trai (Minh)",
  "summary": "Nhận tin Zalo giả danh Công an phường kèm link dichvucong-vneid.vip",
  "risk_level": "DANGER",
  "analysis_id": "anl_20261127_001",
  "transfer_details": {
    "recipient_name": "NGUYEN VAN X",
    "bank_name": "MB Bank",
    "account_number": "990012345678",
    "amount_vnd": 15000000
  }
}
```

### Response (`201 Created`)
```json
{
  "alert_id": "fam_901",
  "status": "PENDING",
  "created_at": "2026-11-27T20:15:00+07:00"
}
```

---

## 4. `PATCH /api/family/alert/:id` — Người bảo hộ phê duyệt hoặc chặn

### Request (`application/json`)
```json
{
  "decision": "BLOCKED" | "APPROVED",
  "guardian_note": "Mẹ ơi lừa đảo đấy, con gọi lại ngay đừng chuyển nhé!"
}
```

### Response (`200 OK`)
```json
{
  "alert_id": "fam_901",
  "status": "BLOCKED",
  "guardian_note": "Mẹ ơi lừa đảo đấy, con gọi lại ngay đừng chuyển nhé!",
  "resolved_at": "2026-11-27T20:15:18+07:00"
}
```

---

## 5. `GET /api/workspace/campaigns` — Danh sách Chiến dịch cho FraudOps Workspace

### Response (`200 OK`)
```json
{
  "campaigns": [
    {
      "id": "CMP-2026-004",
      "title": "Giả danh Công an phường cập nhật định danh VNeID",
      "scenario_group": "Giả danh cơ quan, tổ chức",
      "status": "PENDING" | "VERIFIED",
      "report_count": 37,
      "velocity_24h": 14,
      "entities": {
        "domains": ["dichvucong-vneid.vip"],
        "phones": ["0909123456"],
        "bank_accounts": []
      },
      "ai_dossier_summary": "Các báo cáo tập trung vào kịch bản gọi Zalo giả danh công an phường...",
      "draft_warning": "Cảnh báo: Đang có chiến dịch giả danh công an phường gửi link dichvucong-vneid.vip...",
      "verified_warning": null,
      "updated_at": "2026-11-27T19:50:00+07:00"
    }
  ]
}
```

---

## 6. `PATCH /api/workspace/campaigns/:id/verify` — Chuyên viên duyệt & phát cảnh báo

### Request (`application/json`)
```json
{
  "verified_warning": "Cảnh báo từ đội vận hành: Nhiều người đã nhận tin nhắn cùng tên miền dichvucong-vneid.vip. Tuyệt đối không bấm link hay cài file .apk."
}
```

### Response (`200 OK`)
```json
{
  "id": "CMP-2026-004",
  "status": "VERIFIED",
  "verified_warning": "Cảnh báo từ đội vận hành: ...",
  "verified_at": "2026-11-27T20:10:00+07:00"
}
```

