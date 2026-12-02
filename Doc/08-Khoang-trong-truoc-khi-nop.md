# Phút Một AI còn thiếu gì để nộp?

**Cập nhật sau rà soát.** Bảng bên dưới là ảnh chụp tiến độ tại commit 9a66b38. Phương án phát hành đã được sửa theo tài liệu gốc: Next.js và Supabase/PostgreSQL. Xem [hướng dẫn bản nộp](../README.md).

Rà soát ngày 03/12/2026 tại bản sản phẩm `9a66b38`. Phút Một đã có một tình huống có thể trình diễn trên máy. Lan lưu yêu cầu chuyển 20 triệu, hỏi đúng tài khoản Minh, nhận lời phủ nhận và xem lại chính xác bản Minh đã trả lời. Khoảng trống lớn nhất là đưa trải nghiệm có AI đó đến tay một giám khảo mở app lần đầu.

## 1. Các điều kiện để giám khảo tự dùng được

| Phần | Bằng chứng hiện tại | Cần làm và cách biết đã xong |
|---|---|---|
| Bản chạy trực tuyến | Chưa tìm thấy URL triển khai trong hồ sơ dự án. Flask giới hạn host ở localhost, khởi động server phát triển trên 127.0.0.1 và xử lý request tuần tự. Lần rà này cổng 5051 có tiến trình lắng nghe nhưng GET /health đã quá thời gian chờ, kể cả khi gọi ngoài sandbox. Nguyên nhân chưa được xác định. | Chốt Flask làm bản dự thi. Cấu hình host, tiến trình web triển khai, bước tạo bảng, nơi lưu DB bền vững và giới hạn gọi AI. Từ máy ngoài, mở URL qua HTTPS, tạo hồ sơ, tải lại sau khi dịch vụ khởi động lại. Trong lúc Lan chờ AI, Minh vẫn mở được hộp phiếu. |
| AI là phần cốt lõi | Đã ghi nhận một lần Gemini phân tích tin giả lập và lưu thật. Cũng đã gặp 429, 503 và timeout. Phiên demo gần nhất dùng chế độ bản nháp. | Đặt key/model ở môi trường chạy bản nộp. Cho giám khảo tự nhập một tin mới. Kiểm số tiền, câu trích nguyên văn, trường thiếu và bước xác minh. Thử thêm tin bình thường và một lượt lỗi. Bản nháp hữu ích khi mất dịch vụ, nhưng riêng nhánh đó chưa chứng minh giá trị AI. |
| Một lối vào cho giám khảo | Flask chứa luồng thật. Next.js mặc định dùng mock, Family và Workspace đọc localStorage. Khi tắt mock, các route v1 mà Next.js gọi khác route v2 của Flask. GitHub xác nhận nhánh sản phẩm ở `9a66b38`, còn main ở `29e44f3`; main thiếu backend Case/Family và màn Lan mới. | Gắn URL, ZIP, video và slide với cùng bản đã kiểm. Nếu đóng gói từ nhánh sản phẩm thì không cần đợi merge main. Mở ZIP trong thư mục sạch và chạy theo README. |
| Tài khoản và dữ liệu dùng thử | Hai tài khoản Lan/Minh và SQLite hiện thuộc máy local. Hướng dẫn cũ yêu cầu hai trình duyệt riêng. | Chuẩn bị hai vai trên bản online, cho phép người chấm thử ngay trên dữ liệu giả lập và kiểm hai người chấm đồng thời không xem chéo hồ sơ. Kiểm hướng dẫn bằng cửa sổ mới. Mật khẩu demo phát qua hướng dẫn cho giám khảo, key Gemini chỉ đặt ở server. |

## 2. Các phần còn thiếu so với đặc tả của nhóm

| Phạm vi | Đã có | Còn thiếu |
|---|---|---|
| UC-01–02 · Lan hiểu yêu cầu | Văn bản → Gemini → gợi ý và trích dẫn → SQLite. Chỉnh 5 trường và giữ lịch sử. | Phân tích ảnh thật, giữ nguồn chứng cứ, sửa thông tin và kiểm theo yêu cầu v2. Thử tin thúc ép, tin hợp lệ và tin thiếu ngữ cảnh. |
| UC-03–06 · Lan hỏi Minh | Mời, liên kết hai phía, chọn phần chia sẻ, phản hồi theo vai, hết hạn, thu hồi, sửa hồ sơ làm phiếu cũ hết hiệu lực. Bốn bài test Family chạy đạt trên DB tạm trong lần rà này. | Nghiệm thu trên URL thật với người dùng độc lập. Kiểm luồng mất kết nối, quyền giữa các phiên, trải nghiệm Minh lần đầu và việc Lan hiểu phiếu nào đã hết hiệu lực. |
| UC-07–11 · Cảnh báo cộng đồng | Có đặc tả, hợp đồng dự kiến và giao diện mô phỏng. | Có sự đồng ý báo cáo riêng → lưu báo cáo → tác vụ tìm mẫu từ hai nguồn → người vận hành duyệt → ca mới khớp mẫu → thu hồi. Bài thử ngắn nhất là A/B dùng cùng thủ đoạn nhưng khác tài khoản, C khớp sau duyệt, D gần giống phải bị loại. Cả vòng này là cam kết của đặc tả nhóm. Đề MoMo cho đội tự chọn giải pháp chống lừa đảo. |
| UC-12 · Kiểm dữ liệu và chất lượng | Hồ sơ có chủ, lịch sử và kiểm quyền ở local. | Xóa nguồn và dữ liệu phụ thuộc, tách không gian dùng thử, đo chất lượng bằng dữ liệu giữ riêng, độ trễ và thử với người dùng. Đặc tả đặt 15 ca F và 8 ca C cần kiểm trên bản triển khai. Bốn bài unittest không quy đổi thành bốn ca thi đã nghiệm thu. |

Giả thuyết giá trị cần kiểm là Lan có dừng trước khi chuyển tiền, nhận ra câu thúc ép và chủ động liên hệ Minh qua kênh đã biết hay không. Nhờ một người mới thử bằng điện thoại, ghi hành động đầu tiên, thời gian tới bước xác minh và chỗ cần trợ giúp. Một phản hồi HTTP 201 xác nhận đã lưu hồ sơ. Nó chưa đo được thay đổi trong quyết định của người dùng. [Đặc tả của nhóm, trang 23–25](Phut_Mot_AI_Product_Vision_Use_Case_Spec_v2.pdf#page=23)

## 3. Bộ bài nộp chính thức

| Cần nộp | Tình trạng trong repo | Tiêu chí chốt |
|---|---|---|
| Hướng dẫn PDF tối đa 1 trang A4 | Hướng dẫn hiện là Markdown cho máy local. | Có URL online, tài khoản thử nếu cần đăng nhập và các thao tác để giám khảo nhận một kết quả có ý nghĩa. |
| ZIP toàn bộ mã nguồn và README | Có mã nguồn và README từng phần. Chưa thấy ZIP và README tổng ở gốc. | README có cách chạy, công nghệ, tài sản sẵn có, thư viện mã nguồn mở và công cụ AI đã dùng. Khai báo nguồn/quyền dùng dữ liệu khi áp dụng. ZIP đúng commit, loại key và dữ liệu riêng trên máy. |
| Slide PDF tối đa 10 trang | Có PDF đề xuất 10 trang mô tả cả kế hoạch. Chưa xác nhận là slide chốt. | Tận dụng nội dung về Lan/Minh, thay kế hoạch bằng ảnh của bản chạy thật, số đo đã thu được, giới hạn và đóng góp của AI. Slide này còn dùng cho chung kết. |
| Video MP4 tối đa 3 phút | Chưa thấy MP4 trong repo. | Quay app thật từ tin mới đến bằng chứng, phản hồi của Minh và lịch sử khi sửa số tiền. Chỉ giới thiệu phần Campaign như tính năng đã chạy nếu có vòng thật. |

Hạn nền tảng ghi nhận là **23:59:59 ngày 03/12/2026, GMT+7**. Trước hạn, BTC chấm bài hợp lệ nộp gần nhất. Đội cần giữ sản phẩm truy cập được đến hết ngày thi Techday. Thể lệ quy định đội có 2–3 thành viên. Việc một người đảm nhiệm toàn bộ phần code không cho biết trạng thái đăng ký chính thức; trưởng nhóm kiểm lại email xác nhận đội. [Đề thi và bộ bài nộp](https://techday.momo.vn/topic.html) · [Thể lệ, Điều 6, 10, 12 và 14](https://techday.momo.vn/assets/docs/the-le-cuoc-thi.pdf)

## 4. Thứ tự để nộp trước, học code sau

1. **Đưa một luồng thật lên mạng trước.** Chọn đúng commit, thiết lập host/DB/key, chuẩn bị Lan và Minh, test từ một thiết bị ngoài. Mốc đạt là giám khảo dán tin mới, AI xử lý, Minh trả lời, Lan tải lại vẫn đọc được đúng phiếu.
2. **Chốt một bộ nộp sớm ngay khi luồng đạt.** Từ chính URL đó, làm hướng dẫn A4, README và ZIP, slide và video. Kiểm quyền truy cập, mở thử từng file rồi để trưởng nhóm nộp, giữ xác nhận từ nền tảng.
3. **Hoàn thiện các cam kết còn lại trước hạn nếu đủ thời gian.** Ưu tiên vòng Campaign có duyệt/thu hồi, phân tích ảnh và kiểm dữ liệu theo v2. Nếu chỉ kịp một bản hẹp hơn, ghi đúng phạm vi ở slide, README và video. Nếu đổi bản đã nộp, đồng bộ lại các tài liệu và nộp bộ mới trước hạn.

OpenSpec, chuyển toàn bộ UI sang Next.js và phần giải thích từng dòng có thể xếp sau đường demo, bằng chứng AI và bộ file nộp. Các quyết định còn phụ thuộc vào đội là tài khoản hosting, cấu hình Gemini trên môi trường đó và quyền của trưởng nhóm tại cổng nộp.
