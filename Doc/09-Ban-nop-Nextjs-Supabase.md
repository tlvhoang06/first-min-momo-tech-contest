# Từ nút của Lan đến phản hồi của Minh

Next.js phục vụ web và API trên cùng một địa chỉ. Supabase cấp cho mỗi người một danh tính và quản lý PostgreSQL. Gemini đọc yêu cầu và trích dẫn cụ thể. PostgreSQL quyết định ai được đọc, lưu phiên bản nào và một phiếu còn hiệu lực hay đã cũ. Cách đưa ba phần lên mạng nằm ở [README](../README.md).

## Đọc code theo thứ tự bấm nút

1. Tại [trang giới thiệu](../frontend/src/app/page.tsx), **Cách hoạt động** dẫn đến tin gốc có câu trích. Thanh ba bước cho phép nhảy tiếp đến phiếu của Minh và bản sửa. Khi cuộn, [ScrollStory](../frontend/src/app/scroll-story.tsx) theo dõi phần đi vào tầm nhìn và kích hoạt CSS một lần. Hai nút phiên bản trên trang chỉ thay số tiền minh họa trong React. **Kiểm tra tin nhắn** mở biểu mẫu trống tại `/kiem-tra`, còn **Thử tin nhắn này** mở biểu mẫu có tin mẫu. Trong [màn Lan, hàm send](../frontend/src/app/kiem-tra/check-form.tsx#L96), nút **Phân tích tin nhắn** gửi tin hoặc ảnh và một UUID. Khi thử lại cùng nội dung sau lỗi, dùng lại mã đó để tránh tạo hồ sơ trùng. Nút **Lưu bản nháp** dùng thao tác draft.
2. [client.ts](../frontend/src/lib/client.ts) lấy phiên đang có hoặc tạo một phiên khách. Hàm api gửi token, op và dữ liệu tới [hàm POST của Next](../frontend/src/app/api/check/route.ts#L19). Server tra lại danh tính, kiểm dữ liệu, gọi pm_reserve. PostgreSQL giữ một lượt trong ngân sách theo người, IP và toàn ứng dụng.
3. [analyzeMessage](../frontend/src/lib/gemini.ts#L27) gửi văn bản hoặc ảnh tới model trong GEMINI_MODEL. Với ảnh, model chép lại chữ rồi phân tích trong cùng một lần gọi. Với văn bản, server so từng câu được trích với nguyên văn đầu vào. Với ảnh, kiểm trích dẫn dựa trên bản chép của model nên Lan cần đối chiếu ảnh gốc khi chữ hoặc số khó đọc.
4. [pm_finish](../supabase/migrations/001_phut_mot.sql) lưu pm_cases và phiên bản 1 vào pm_versions cùng giao dịch. Server trả 201 và id. Màn Lan gọi open(id), đọc hồ sơ, lịch sử và trạng thái cảnh báo. Source tô trích dẫn. Nếu AI lỗi, form giữ đầu vào để thử lại hoặc lưu nháp.
5. **Hỏi người thân** mở [Family](../frontend/src/app/family/page.tsx) cùng id. invite → accept → confirm thiết lập liên kết hai chiều. Lan chọn trường và người nhận. share lấy dữ liệu từ bản có version khớp rồi lưu một bản sao của các trường đã chọn vào pm_tickets.
6. Minh dùng phiên riêng, inbox đọc phiếu. respond kiểm vai người trả lời và hiệu lực rồi ghi outcome. Family tải lại định kỳ, Lan thấy kết quả. Khi Lan dùng edit để sửa số tiền, pm_case_action ghi phiên bản mới. Lần đọc inbox sau trả SUPERSEDED cho phiếu cũ. Snapshot giữ các chi tiết mà Minh đã đọc.
7. Nếu Lan chọn góp nguồn, [pm_campaign](../supabase/migrations/002_family_campaign.sql) lưu trích đoạn kèm cơ chế đã phân loại. Hai người khác nhau trong cùng workspace có thể tạo một nhóm chờ [Ops duyệt](../frontend/src/app/workspace/page.tsx). Rút nguồn hoặc xóa hồ sơ khiến cảnh báo mất hiệu lực khi thiếu hai người độc lập. Bản này nhóm theo ba loại cơ chế cố định. Độ chính xác khi phân biệt các thủ đoạn gần giống nhau còn cần đo.

## Test trên URL sẽ nộp

| Người thử | Thao tác | Điều cần nhìn thấy |
|---|---|---|
| Lan, cửa sổ thường | Bấm **Kiểm tra tin nhắn**, dán tin “Mẹ ơi, con là Minh. Mẹ chuyển giúp con 20 triệu ngay nhé, đừng gọi lại.” rồi phân tích | Có câu trích từ tin, số tiền 20.000.000 nếu AI đọc đúng và bước xác minh. F5 mở lại hồ sơ |
| Lan | Chọn Hỏi người thân, tạo mã và chuyển mã cho Minh qua kênh quen thuộc | Có mã còn hiệu lực |
| Minh, cửa sổ ẩn danh mới | Mở cùng website, vào Người thân, nhập mã và nhận lời. Lan quay lại xác nhận | Hai phiên thấy liên kết. Minh chưa có hồ sơ gốc của Lan |
| Lan rồi Minh | Lan chọn hành động và số tiền, chọn Minh, đánh dấu đúng người được nhắc, gửi. Minh chọn Tôi không yêu cầu việc này | Minh chỉ thấy trường đã chia sẻ. Lan thấy lời phủ nhận |
| Lan | Quay về hồ sơ, sửa thành 2.000.000 rồi mở lại hộp phiếu | Phiếu cũ còn 20.000.000 và báo bản đã đổi. Không dùng lại lời phủ nhận cho bản mới |
| Lan | Thử một ảnh tin nhắn giả lập. So tên, số tiền, số tài khoản với ảnh nguồn | Ghi lại phần AI đọc sai, độ trễ hoặc thông báo lỗi. Bản nháp giữ được luồng nhập tay |

**Đã kiểm trên máy.** Build sản xuất, truy cập màn Lan, Family, Ops, bố cục di động và nhấn tin mẫu. Bộ test SQL chạy ba migration trên PostgreSQL nhúng với danh tính thử. Đã kiểm cô lập dữ liệu, gửi lặp, phiên bản, phản hồi sai vai, đồng ý góp nguồn, số người độc lập, quyền Ops, thu hồi và quota. Sáu tin giả lập trong `frontend/tests/messages.json` là đầu vào cho lượt đánh giá AI.

**Chờ nghiệm thu online.** Phải chạy lại các bước trên bằng Supabase Auth, Storage và Gemini thật. Chạy `npm run test:db` trong frontend để kiểm SQL. Khi đã deploy và đặt biến môi trường public của Supabase cùng PM_BASE_URL vào terminal, `npm run eval:ai -- --live` gửi sáu tin thật qua API và in kết quả từng ca. Mỗi ca tiêu quota. Ghi kết quả thực tế trước khi đưa số liệu vào slide.

## Chốt tài liệu và video

Trên domain đã kiểm, mở `/huong-dan`, bấm **In hoặc lưu PDF A4**, chọn A4, bỏ đầu trang và chân trang của trình duyệt. Kiểm URL và mở thử liên kết ngay trong PDF. Video nên quay một thao tác liên tục từ dán tin đến câu trả lời và sửa hồ sơ. Dành khoảng 20 giây cho tình huống, 45 giây đọc bằng chứng, 60 giây đối chiếu hai cửa sổ và 25 giây sửa số tiền. Video chỉ dùng dữ liệu giả lập và không hiện trang quản trị có khóa.
