# Bàn giao backend cho Dev B

## Landing page kể chuyện theo cuộn

Đọc [trang chủ](../frontend/src/app/page.tsx) để sửa lời dẫn và tình huống. [ScrollStory](../frontend/src/app/scroll-story.tsx) theo dõi các khối có data-reveal bằng IntersectionObserver. [product.css](../frontend/src/app/product.css) tạo chuyển động khi khối nhận lớp story-seen. HTML gốc hiển thị đầy đủ khi tắt JavaScript. Nút đổi số tiền trong minh họa dùng React tại máy. Nút Kiểm tra tin nhắn mới mở màn thao tác. [Cách kiểm bằng bàn phím, điện thoại và chế độ giảm chuyển động](06-Tham-khao-UX.md)

## Bản triển khai Next.js ngày 03/12

Chạy thư mục `frontend` tại cổng 3000. Trang giới thiệu và sơ đồ ở `/`. Màn Lan ở `/kiem-tra`, hộp phiếu ở `/family`, màn vận hành ở `/workspace`. Component dùng hàm `api()` để lấy phiên Supabase và gửi thao tác tới Next. Mọi lần nhấn gửi cần giữ nguyên nội dung cho tới khi nhận phản hồi. Chỉ hiển thị là đã phân tích khi đọc được trường analysis của đúng hồ sơ. Với phản hồi của Minh, luôn hiển thị snapshot và validity của chính phiếu. UI đã thử ở 390 px, trang rộng và chế độ giảm chuyển động. Các kịch bản cổng 5051 dưới đây thuộc Flask. [Luồng và cách test bản triển khai](09-Ban-nop-Nextjs-Supabase.md) · [Giao ước hiện hành](../API_CONTRACT.md)

Hiện Dev A phụ trách cả hai phía. Để tự đóng vai Lan và Minh trên cùng máy, dùng [kịch bản test với hai tài khoản demo](05-Tu-test-Lan-va-Minh.md). Khi chỉnh giao diện Case và Family, đối chiếu với [ba landing page và thứ tự ưu tiên cho bản nộp](06-Tham-khao-UX.md).

## Màn Lan trên cổng 5051

Trang kiểm tra mới dùng cùng API và cookie của Family. Nút **Hỏi người thân** dẫn tới trang xem trước với đúng mã hồ sơ. Lời khuyên và trích đoạn mang dữ liệu của lần phân tích gốc. Các chi tiết đối chiếu mang phiên bản mới nhất đã lưu. [Cách test và đánh giá hành trình của Lan](07-Man-Lan-va-kiem-chung-san-pham.md)

## Mốc hiện tại · Family Shield chạy local

Đọc [bản đồ đặc tả và trạng thái](00-Dac-ta-va-trang-thai.md) trước khi nối màn mới. S03 dùng `/api/trusted-links`; S04 gửi `case_version`, người được nhắc đến và danh sách trường được chia sẻ; S05 đọc `/api/verifications`. Hiển thị cả validity, outcome và thời điểm, kể cả khi người dùng mở lại phiếu sau khi hồ sơ đã sửa. Sau khi nhận 409/410, tải lại từ server. Dùng [API v2](../API_CONTRACT.md) và [kịch bản hai cửa sổ](04-Family-Shield.md) để đối chiếu với trang Flask. Family local sử dụng cookie cùng origin. Giao diện Next.js v1 hiện còn mock; phần triển khai cần thống nhất cùng origin/proxy và workspace trước khi demo online.

## Sửa chi tiết đối chiếu · UC-02

Hiển thị `details` và `case_version` từ GET. Dùng `analysis` để giải thích lần AI đọc tin gốc. Khi bấm lưu, gửi PATCH với số phiên bản trên màn hình và các trường đã đổi. Dùng kết quả 200 để render lại, kể cả khi giá trị được xóa về null. Khi nhận 409, giữ nội dung đang nhập và báo người dùng tải lại bản hiện hành. Mỗi mục trong `history` có giá trị chi tiết của bản đó và `changed_fields` đánh dấu phần người dùng sửa. [Bài thực hành](03-Sua-ho-so.md) · [Ví dụ API](../API_CONTRACT.md).

## Chạy thử nút Gemini · UC-01

Khi phân tích lỗi, đọc và hiển thị `error.message` từ Flask. HTTP 503 / `ANALYSIS_UNAVAILABLE` có thể kèm “Gemini HTTP 429”, thiếu cấu hình, timeout hoặc lỗi kiểm tra câu trích. Mã của Google nằm trong thông báo, còn mã HTTP mà browser nhận từ Flask là 503. Giữ nội dung ô nhập để người dùng thử lại. Trang local hiện đã hiển thị trường này.

Nếu launcher dừng ở `GET /v1beta/models` với HTTP 400, lỗi xảy ra ở terminal trước khi Flask của phiên đó khởi động. Xem mục **Khi thử gặp lỗi** trong [bài 2](02-Gemini-tu-nut-bam-den-SQLite.md). Nút phân tích trên frontend chỉ hoạt động sau khi launcher đã in địa chỉ server.

Chạy `python backend/start_gemini.py` trong terminal VS Code, nhập key ở lời nhắc ẩn, chọn model text hỗ trợ JSON schema và mở địa chỉ Flask in ra (mặc định cổng 5051). Nút phân tích gửi `POST /api/cases/analyze` với cookie phiên và `Idempotency-Key`. UI giữ tin nhập khi nhận `503 ANALYSIS_UNAVAILABLE`. Khi nhận `201` và `state=ANALYZED`, dùng `analysis.next_action`, `analysis.evidence` và `case_id` để hiển thị; lần GET sau reload đọc hồ sơ từ DB. Key và tên model dùng cho lời gọi Google được cấu hình ở backend. [Các bước kiểm tra từ Network đến SQLite](02-Gemini-tu-nut-bam-den-SQLite.md).

Ngày 02/12, một lần POST qua Gemini thật đã trả 201 cho tin giả lập “Chuyển tôi 20 triệu”. Đã đối chiếu ID trên UI với dòng SQLite: `amount_vnd=20000000`, `bank_code=null`, `account_number=null`, `data_status=INCOMPLETE`. UI có thể hiện số tiền đã đọc và ghi “Chưa rõ” cho hai trường còn thiếu. GET sau reload đã được kiểm tra bằng dữ liệu mô phỏng; có thể kiểm tra lại ca thật bằng F5 ở đúng tab đã gửi. Hai lần gọi trước đó trả 503, nên giữ bản nhập khi gặp lỗi.

**Cách theo dõi request trong VS Code:** Mục 3 của [bài thực hành local](01-Chay-luong-core.md) chỉ vị trí bắt đầu, hàm tiếp nhận và điểm quay về UI cho mở trang, lưu, F5 và phân tích. Sau POST thành công, UI dùng ngay JSON trả về. Khi tải lại URL có `?case=`, UI gọi GET để đọc dữ liệu đã lưu.

## Bản local đã chạy · Trang thử cùng origin

Bắt đầu bằng [bài thực hành POST và GET](01-Chay-luong-core.md). Chạy `python backend/app.py`, mở http://127.0.0.1:5050 và dùng nút **Lưu bản nháp**. Dev B có thể quan sát request thật trong Network để chuẩn bị màn hình. API local dùng cookie HttpOnly do trang chủ cấp và SQLite. Phần tích hợp Next.js với Supabase Bearer/workspace nằm ở bước sau. Nút Gemini cần cấu hình model và khóa tại server. Luồng lưu/đọc local đã được kiểm tra độc lập với dịch vụ AI.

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
3. Trong [màn kiểm tra](../frontend/src/app/kiem-tra/check-form.tsx), giữ bản nhập khi lỗi. Sau khi tạo thành công, giữ ID trong đường dẫn hoặc cơ chế điều hướng có thể khôi phục sau reload.
4. Trong [thẻ kết quả](../frontend/src/components/AnalysisResultCard.tsx), hiển thị hành động trước, tiếp theo là bằng chứng và các trường chưa rõ. Dùng kiểu v2 cho luồng này. Các nút gửi Family/Report cần contract tương ứng trước khi nối dữ liệu v2 vào chúng.
5. Khi backend có URL chạy thử, kiểm tra bằng một tin tự nhập, reload hồ sơ rồi thử gửi với mạng ngắt quãng. Ghi lại HTTP status và `case_id` để hai dev đối chiếu số hồ sơ thực sự được tạo.
