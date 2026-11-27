# API Contract — FirstMin (Chặn lừa đảo từ phút đầu)

> **Mục đích:** Hợp đồng API chốt chung giữa **Dev A (`backend/`)** và **Dev B (`frontend/`)** để 2 bên code song song không xung đột.
> Khi `NEXT_PUBLIC_USE_MOCK=false` và cấu hình `NEXT_PUBLIC_API_BASE_URL` trong `frontend/.env.local`, Frontend sẽ tự động gọi trực tiếp các endpoint bên dưới.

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

