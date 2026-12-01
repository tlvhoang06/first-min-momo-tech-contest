# Bàn giao backend cho Dev B

## Chạy thử nút Gemini · UC-01

Chạy `python backend/start_gemini.py` trong terminal VS Code, nhập key ở lời nhắc ẩn, chọn model text hỗ trợ JSON schema và mở địa chỉ Flask in ra (mặc định cổng 5051). Nút phân tích gửi `POST /api/cases/analyze` với cookie phiên và `Idempotency-Key`. UI giữ tin nhập khi nhận `503 ANALYSIS_UNAVAILABLE`. Khi nhận `201` và `state=ANALYZED`, dùng `analysis.next_action`, `analysis.evidence` và `case_id` để hiển thị; lần GET sau reload đọc hồ sơ từ DB. Key và tên model dùng cho lời gọi Google được cấu hình ở backend. [Các bước kiểm tra từ Network đến SQLite](02-Gemini-tu-nut-bam-den-SQLite.md).

Đã kiểm tra đường POST → ghi JSON → GET với phản hồi AI mô phỏng và DB thử riêng. Cần key của project để ghi nhận kết quả gọi Gemini thật.

**Cách theo dõi request trong VS Code:** Mục 3 của [bài thực hành local](01-Chay-luong-core.md) chỉ vị trí bắt đầu, hàm tiếp nhận và điểm quay về UI cho mở trang, lưu, F5 và phân tích. Sau POST thành công, UI dùng ngay JSON trả về. Khi tải lại URL có `?case=`, UI gọi GET để đọc dữ liệu đã lưu.

## Bản local đã chạy · Trang thử cùng origin

Bắt đầu bằng [bài thực hành POST và GET](01-Chay-luong-core.md). Chạy `python backend/app.py`, mở http://127.0.0.1:5050 và dùng nút **Lưu trên máy**. Dev B có thể quan sát request thật trong Network để chuẩn bị màn hình. API local dùng cookie HttpOnly do trang chủ cấp và SQLite. Phần tích hợp Next.js với Supabase Bearer/workspace nằm ở bước sau. Nút Gemini cần cấu hình model và khóa tại server. Luồng lưu/đọc local đã được kiểm tra độc lập với dịch vụ AI.

## 01/12/2026 · UC-01 · Phân tích văn bản và mở lại hồ sơ

**Thiết kế đích khi tích hợp online:** [Contract và JSON mẫu](../API_CONTRACT.md).

### Điều thay đổi và lý do

| Frontend đang dùng | Thiết kế cho lần tích hợp tới | Lý do |
|---|---|---|
| `POST /api/analyze` trả kết quả cho trang hiện tại | `POST /api/cases/analyze` tạo hồ sơ có ID. `GET /api/cases/{case_id}` đọc lại hồ sơ. | Người dùng có thể mở lại kết quả sau khi tải lại trang. Hai thao tác tạo và đọc có chi phí và tác dụng khác nhau. |
| `analysis_id` | `case_id` và `case_version` | ID cho biết đang xem hồ sơ nào. Version cho biết đang xem nội dung ở lần sửa nào. Sau này phiếu Family sẽ gắn với cả hai. |
| Một nhãn `risk_level` | Hai trường `analysis.signal_status` và `analysis.data_status` | Cùng một tin có thể vừa có dấu hiệu gây áp lực, vừa thiếu ngân hàng và tài khoản để đối chiếu. Suy ra cả hai giá trị từ nhãn cũ sẽ làm mất thông tin. |
| `highlighted_evidence` với câu trích và lý do | `analysis.evidence[]` bổ sung nguồn và nhận định | Người đọc nhìn được câu chữ nào hỗ trợ nhận định nào. |

### Đường đi của một tin nhắn

Sơ đồ mô tả luồng sẽ triển khai. Lan nhập “Mẹ chuyển giúp con 20 triệu, đừng gọi lại.”

```mermaid
sequenceDiagram
    actor Lan
    participant UI as Frontend
    participant API as Backend
    participant AI as Model AI
    participant DB as PostgreSQL
    Lan->>UI: Bấm Kiểm tra
    UI->>API: POST văn bản, token phiên, key của lần gửi
    API->>API: Kiểm tra phiên, quyền và key
    API->>AI: Yêu cầu trích chi tiết và dẫn chứng
    AI-->>API: Đề xuất số tiền, câu trích và bước kiểm tra
    API->>API: Kiểm tra kiểu dữ liệu và câu trích với bản gốc
    API->>DB: Lưu hồ sơ riêng và phiên bản 1
    API-->>UI: 201, ID hồ sơ và kết quả đã lưu
    UI-->>Lan: Hiện bước nên làm và câu “đừng gọi lại”
    Lan->>UI: Mở lại hồ sơ
    UI->>API: GET theo ID với token phiên
    API->>DB: Đọc kết quả theo chủ hồ sơ và workspace
    API-->>UI: 200, phiên bản và kết quả hiện hành
```

**Vì sao cần key bên cạnh ID?** Server có thể đã lưu xong trong khi điện thoại mất mạng trước khi nhận được ID. Frontend vẫn biết key đã tạo trước khi gửi. Khi thử lại bằng key đó, server nhận ra cùng một thao tác và trả về hồ sơ đã có.

**Vì sao cần nguồn bên cạnh kết quả AI?** Trong ví dụ, “20 triệu” cho phép trích số tiền thành `20000000`, còn “đừng gọi lại” là bằng chứng cho lời dặn tránh gọi. Nội dung chưa nêu tên người con, ngân hàng hay tài khoản. UI có thể hiển thị “Chưa rõ” cho nơi nhận và đề nghị gọi qua số đã lưu.

### Các điểm nối cho Dev B

1. Trong [kiểu dữ liệu API](../frontend/src/types/api.ts), thêm kiểu request/response Case v2 theo JSON mẫu. Các component Family và Report còn dùng v1.
2. Trong [API client](../frontend/src/lib/api-client.ts), thêm hàm tạo và đọc hồ sơ. Truyền token phiên, giữ cùng key khi retry và đọc lỗi theo HTTP status cùng `error.code`.
3. Trong [màn kiểm tra](../frontend/src/app/page.tsx), giữ bản nhập khi lỗi. Sau khi tạo thành công, giữ ID trong đường dẫn hoặc cơ chế điều hướng có thể khôi phục sau reload.
4. Trong [thẻ kết quả](../frontend/src/components/AnalysisResultCard.tsx), hiển thị hành động trước, tiếp theo là bằng chứng và các trường chưa rõ. Dùng kiểu v2 cho luồng này. Các nút gửi Family/Report cần contract tương ứng trước khi nối dữ liệu v2 vào chúng.
5. Khi backend có URL chạy thử, kiểm tra bằng một tin tự nhập, reload hồ sơ rồi thử gửi với mạng ngắt quãng. Ghi lại HTTP status và `case_id` để hai dev đối chiếu số hồ sơ thực sự được tạo.
