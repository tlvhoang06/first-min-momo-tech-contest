# Phút Một AI · Đặc tả để code và trạng thái triển khai

**Quyết định kiến trúc cho bản nộp (03/12).** Dùng Next.js cho cả giao diện và API, Supabase Auth, PostgreSQL có RLS và Supabase Storage riêng tư. Flask/SQLite bên dưới là bản thử local. Quyết định này thay cho đề xuất đưa bản Flask lên mạng ở các nhật ký trước. [Đề xuất trang 6](Phut_Mot_AI_Product_Proposal_Updated.pdf#page=6) · [Đặc tả trang 19](Phut_Mot_AI_Product_Vision_Use_Case_Spec_v2.pdf#page=19)

**Cập nhật 02/12/2026.** Một người gửi tin nhắn hoặc ảnh đáng ngờ, xem lời khuyên có dẫn chứng rồi có thể nhờ đúng người thân đối chiếu. Người gửi có thêm lựa chọn góp một bản báo cáo riêng. Chuyên viên vận hành đọc các báo cáo đã được chia sẻ để xem xét và phát hành cảnh báo cộng đồng.

## Nhóm đọc tài liệu nào?

Dev A hiện phụ trách cả sản phẩm. Để chạy thử ngay trước khi sửa UI, đọc [kịch bản một người đóng hai vai](05-Tu-test-Lan-va-Minh.md), sau đó dùng [mẫu landing page và tiêu chí kiểm tra trên điện thoại](06-Tham-khao-UX.md).

| Câu hỏi | Nguồn chuẩn |
|---|---|
| Ai dùng, được làm gì, thế nào là xong? | [Product Vision & Use Case Spec v2](Phut_Mot_AI_Product_Vision_Use_Case_Spec_v2.pdf). Trang 6–16 mô tả UC-01 đến UC-12; trang 16–22 chốt quyền, trạng thái, dữ liệu và API; trang 23–24 có F01–F15 và C01–C08. |
| Vì sao chọn vấn đề này và demo cho ai? | [Đề xuất sản phẩm](Phut_Mot_AI_Product_Proposal_Updated.pdf), nhất là tình huống Lan và Minh. V2 là căn cứ triển khai khi proposal mô tả hẹp hơn. |
| Frontend gửi gì, backend trả gì ở phiên bản repo này? | [API contract](../API_CONTRACT.md). Phần V2 mô tả Case và Family local. Phần V1 ghi API mà giao diện Next.js hiện còn tham chiếu. |
| Mốc, điều kiện và bộ nộp? | [Thể lệ](the-le-cuoc-thi.pdf), điều 10 và 14. Tài liệu local ghi hạn 23:59:59 ngày 03/12/2026 GMT+7. Đối chiếu thông báo BTC khi nộp. |

## Có thể demo đến đâu?

### Kiểm tra ngày 03/12/2026 trên máy demo

Server Flask đã được bật lại ở cổng 5051. [Trang chính của Lan](http://127.0.0.1:5051/) hiện giao diện **Kiểm tra tin nhắn đáng ngờ**. Đã kiểm tra HTTP 200 cho trang này, trang Người thân và `/health`. Cả hai tài khoản demo đã đăng nhập thành công. Tại thời điểm kiểm tra, Lan và Minh chưa liên kết, mỗi hộp phiếu có 0 phiếu. Bốn bài kiểm thử tự động Family đã chạy đạt trên SQLite tạm.

| Hạng mục | Tiến độ có thể kiểm chứng |
|---|---|
| Lan nhập tin, lưu, sửa và đọc lại | Chạy trên máy với SQLite. Dùng **Lưu bản nháp** cho buổi diễn tập. Mở lại URL hồ sơ bằng cùng phiên trình duyệt để kiểm tra dữ liệu sau F5. |
| Phân tích bằng Gemini | Đã có một lượt trả 201 với tin giả lập ở buổi trước. Lượt kiểm tra sau đó gặp timeout. Server vừa bật dùng chế độ local, chưa cấu hình key/model cho phiên này. |
| Lan hỏi và Minh trả lời | Có luồng mời, xác nhận hai phía, chọn trường để gửi, phủ nhận và lưu lịch sử theo phiên bản. Thử từ đầu bằng [kịch bản Lan và Minh](05-Tu-test-Lan-va-Minh.md). |
| Sẵn sàng nộp | Đã có đường demo văn bản và Family ở local. Còn thiếu bằng chứng chạy trên URL công khai cho giám khảo, luồng xử lý ảnh, vòng báo cáo → vận hành duyệt → cảnh báo, và kết quả nghiệm thu trên bản triển khai. |

Muốn thử thêm Gemini trong khi vẫn giữ server diễn tập, mở terminal VS Code tại thư mục MoMo, đặt `$env:FIRSTMIN_PORT='5052'` rồi chạy `python backend/start_gemini.py`. Dán key ở lời nhắc ẩn và chọn model trong danh sách. Khi terminal báo Running on, mở `http://127.0.0.1:5052/`. Hai cổng dùng chung SQLite mặc định.

| Phần | Hiện trạng trên nhánh backend | Điều kiện để nghiệm thu phần còn lại |
|---|---|---|
| UC-01, phân tích | Văn bản đã đi qua Gemini thật, lưu SQLite và đọc lại. Có UI báo lỗi model/quota. | Ảnh mới đi qua model thật, kiểm tra nguồn và dữ liệu thiếu; chạy bộ F01–F04 trên URL triển khai. |
| UC-02, sửa hồ sơ | Sửa 5 trường, giữ bản gốc và các phiên bản, phát hiện tab cũ. | Bổ sung sửa nguồn chứng cứ/người bị mạo danh theo spec; kiểm lại khi nối UI chính. |
| UC-03–06, Family | Chạy local với hai tài khoản, mã mời dùng một lần, xác nhận hai phía, phiếu 30 phút, phản hồi theo vai, thu hồi và mất hiệu lực khi sửa hồ sơ. Kịch bản hai người đã chạy trên Chrome. | Đưa account vào workspace demo biệt lập, nối giao diện sản phẩm, chạy đủ F05–F15 trên bản online. Hướng dẫn và giới hạn local ở [Bài 4](04-Family-Shield.md). |
| UC-07–11, Campaign | Có đặc tả và UI mock v1. Backend v2 chưa chạy vòng báo cáo → worker → Ops → cảnh báo. | Từ kho rỗng dùng A/B tạo ứng viên có nguồn, Ops duyệt, C khớp, D bị loại, thu hồi có hiệu lực. Chạy C01–C08. |
| UC-12, dữ liệu và bàn giao | Local đọc được lịch sử chi tiết và phản hồi. | Xóa nguồn và dữ liệu phụ thuộc, kiểm quyền giữa workspace, chạy benchmark, kiểm URL bằng tài khoản mới và gắn mã commit với bộ nộp. |

## Quyết định cho Dev A và Dev B

| Điểm cần chốt | Quyết định hoặc đề xuất | Lý do và cách kiểm chứng |
|---|---|---|
| Bằng chứng Family khi một người sửa số tiền (UC-02–06, BR-07–19) | **Đã triển khai local.** Phiếu chụp đúng những trường người gửi tick ở một phiên bản. Lưu `outcome` và tính `validity` riêng. | Minh có thể phủ nhận bản 1 trong khi Lan đã sửa thành bản 2. Thử sửa hồ sơ sau phản hồi: bản cũ hiện `SUPERSEDED` và còn lịch sử. |
| Danh tính khi chưa có Supabase (UC-03–06, BR-14/38) | **Đã chọn cho local.** Tài khoản và phiên đăng nhập được kiểm ở Flask; cookie khách vẫn phục vụ Scam Journey. Khi đăng nhập lần đầu từ phiên khách, các hồ sơ thuộc phiên đó chuyển sang tài khoản vừa đăng nhập. | Hai tab dùng chung cookie sẽ đại diện cùng một người. Dùng hai trình duyệt hoặc cửa sổ ẩn danh để thử đúng hai danh tính. Trước phát hành cần chọn cơ chế Auth/DB triển khai và kiểm hai workspace riêng theo v2. |
| Giao diện khi thời gian ngắn | **Đề xuất cho một người làm.** Hoàn thiện trước đường demo đang chạy trên Flask. Khi nối từng màn Next.js, dùng API v2 làm nguồn trạng thái. | Dùng cùng kịch bản Lan – Minh để kiểm sau mỗi lần thay màn. Cùng một ID phiếu phải cho cùng kết quả sau F5 ở hai UI. |
| Phát hiện mẫu Campaign (UC-08–10, BR-22–35) | **Đề xuất triển khai tiếp theo đúng v2.** Ghi report và job trong cùng transaction; worker so cơ chế và chứng cứ, Ops quyết định công bố. | Cùng một thủ đoạn có thể đổi tài khoản nhận. Dùng A/B khác số tài khoản để khám phá mẫu; giữ riêng C/D để kiểm khả năng khớp và loại trừ. |
| Thứ tự đến bản nộp | **Đề xuất cho Dev A.** Kiểm luồng Case và Family đã chạy, đưa luồng đó lên URL thử sớm, sau đó hoàn thiện consent, report và job để diễn được vai vận hành. | URL hoạt động và vòng demo ba vai là các phụ thuộc lâu nhất. Chỉ ghi PASS sau khi chạy thực tế trên URL, ghi rõ phần mới thử local hoặc còn mock. |

## Thứ tự học phần đã có

1. [POST và GET hồ sơ](01-Chay-luong-core.md)
2. [Tin nhắn → Gemini → SQLite](02-Gemini-tu-nut-bam-den-SQLite.md)
3. [PATCH và lịch sử](03-Sua-ho-so.md)
4. [Hai tài khoản đối chiếu một phiếu](04-Family-Shield.md)
5. [Màn Lan ở cổng 5051, cách tự test và đánh giá trước khi nộp](07-Man-Lan-va-kiem-chung-san-pham.md)
