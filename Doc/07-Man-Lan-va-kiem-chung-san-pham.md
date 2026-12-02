# Bài 7 · Lan nhận tin tự xưng là con và phải quyết định ngay

## Mở đúng màn đang chạy

Mở [Kiểm tra tin nhắn đáng ngờ trên cổng 5051](http://127.0.0.1:5051/static/lan.html). Giữ terminal Gemini đang chạy. Bản Flask đã mở từ trước lần cập nhật còn giữ trang chủ cũ trong bộ nhớ. Link trực tiếp phục vụ giao diện mới trên cùng server, dùng cùng cookie, SQLite và cấu hình Gemini. Sau lần khởi động bình thường kế tiếp bằng `python backend/start_gemini.py`, [trang chủ](http://127.0.0.1:5051/) cũng phục vụ cùng màn mới.

Bạn có thể thử với tư cách khách. Để giữ hồ sơ dưới tài khoản Lan, đăng nhập Lan ở [Người thân](http://127.0.0.1:5051/family) trước, rồi mở màn kiểm tra trong cùng cửa sổ. [Cặp tài khoản dùng trên máy demo](05-Tu-test-Lan-va-Minh.md)

## Tự test màn mới trong năm bước

| Bước | Thao tác | Dấu hiệu đạt |
|---|---|---|
| 1 | Dán “Mẹ ơi, con là Minh. Mẹ chuyển giúp con 20 triệu ngay nhé, đừng gọi lại.” Bấm **Phân tích tin nhắn**. | Trang báo đang đọc và gợi ý đối chiếu qua danh bạ trong lúc chờ. Nội dung vẫn nằm trong ô. |
| 2 | Nếu Gemini trả kết quả, đọc **Việc nên làm tiếp theo** và **Dấu hiệu trong tin gốc**. | Gợi ý có thể thực hiện được. Câu trích khớp nguyên văn với tin. Kiểm số tiền **20.000.000 đồng**. Ngân hàng và tài khoản thiếu phải hiện **Chưa rõ**. Nếu AI thêm dữ kiện nguồn không có, ghi lỗi chất lượng AI dù trang đã lưu thành công. |
| 3 | Nếu Gemini lỗi, mở **Chi tiết lỗi**. Thử **Lưu bản nháp** với chính tin đang nằm trong ô. Bạn cũng có thể bắt đầu từ trang mới và chọn lưu nháp để kiểm tra nhánh này. | Trang báo **Đã lưu bản nháp**. Các trường ban đầu là **Chưa rõ**. Nhánh này vẫn cho Lan sửa chi tiết và hỏi người thân. |
| 4 | Mở **Sửa chi tiết**, nhập hoặc đổi số tiền rồi bấm **Lưu chi tiết đã sửa**. Ghi lại URL và nhấn F5. | Số tiền mới và phiên bản mới còn đó. **Tin nhắn gốc** giữ nguyên. Trong **Chi tiết kỹ thuật** thấy cùng ID, PATCH 200 lúc sửa và GET 200 sau F5. |
| 5 | Bấm **Hỏi người thân**. Dừng ở trang xem trước hoặc đăng nhập. | URL có `/family?case=` và đúng ID vừa ghi lại. Lan phải chọn người nhận và chi tiết mới gửi được phiếu. Lượt test màn Lan kết thúc ở đây. |

**Một tin đối chứng.** Thử “Mẹ ăn cơm chưa? Tối con gọi.” và xem màn có làm Lan hiểu nhầm rằng app đã xác nhận danh tính Minh không. Với phản hồi `NO_CLEAR_SIGNAL`, màn ghi “Chưa thấy dấu hiệu rõ trong đoạn tin này” và nhắc rằng danh tính còn cần xác minh. Tín hiệu và căn cứ phụ thuộc vào tin gửi cũng như kết quả thực của model.

## Những gì đã đổi và đường chạy trong VS Code

Trang cũ ưu tiên lưu và đưa mã HTTP ra trước. Trang mới ưu tiên phân tích, ghi rõ dữ liệu được gửi tới Gemini, đưa gợi ý cùng bằng chứng lên trước phần sửa hồ sơ. **Chưa rõ** là giá trị thiếu. **Lưu bản nháp** ghi văn bản vào SQLite ở phía server. **Hỏi người thân** mở bản xem trước. Hai thao tác đó có mục đích khác nhau và đều làm được khi chưa có kết quả AI.

| Thứ tự | Ctrl+P trong VS Code | Dữ liệu đi đâu? |
|---|---|---|
| 1 | `backend/app.py:103` → `backend/static/lan.html` | GET / trả HTML và cấp cookie cho khách. Link trực tiếp gọi GET / một lần để chuẩn bị cùng phiên. |
| 2 | `backend/static/lan.js:84` → `backend/static/lan.js:103` | Bấm nút kích hoạt submit. Trình duyệt lấy văn bản và route từ nút rồi gửi POST, kèm JSON và khóa nhận diện lần gửi. |
| 3 | `backend/app.py:167` → `backend/analyze.py:54` → `backend/app.py:225` | Nút phân tích gọi Gemini rồi kiểm cấu trúc và câu trích. Nút lưu bản nháp đi thẳng đến INSERT. Phân tích lỗi thì backend trả 503 trước bước ghi. Hai nhánh thành công trả ID của hồ sơ. |
| 4 | `backend/static/lan.js:49` → `backend/static/case-editor.js:6` | Hàm display lấy lời khuyên và bằng chứng từ analysis, lấy giá trị hiện hành từ details. Form sửa và link sang Family nhận cùng ID. |
| 5 | `backend/static/case-editor.js:50` → `backend/app.py:245` | Sửa gửi PATCH với expected_version. Server ghi dòng mới trong case_versions rồi trả hồ sơ đã cập nhật. JS gọi lại display. |
| 6 | `backend/static/lan.js:61` → `backend/app.py:145` | F5 đọc mã từ URL, GET theo ID và chủ phiên. SQLite trả tin nguồn và các phiên bản. Trang hiển thị lại từ kết quả đã lưu. |

**Kết quả kiểm tra ngày 02/12.** Chrome đã chạy màn thật ở 5051 với chiều rộng 390 và 1280 px. Ở 390 px, nút chính nằm trong màn hình đầu 844 px và trang vừa chiều ngang. Đã bấm lưu nháp, sửa thành 20 triệu, F5 đọc lại, mở Family đúng ID. Một lần gửi tin giả lập tới Gemini thật bị hết thời gian chờ và server trả 503. Nhánh này giữ được nội dung để lưu. Hai loại kết quả có dấu hiệu và chưa thấy dấu hiệu cùng thao tác thử lại bằng bàn phím đã kiểm bằng phản hồi mô phỏng. Lần chạy này chưa có phản hồi thành công mới từ Gemini thật. Lần nhận 201 trước đây được ghi ở [Bài 2](02-Gemini-tu-nut-bam-den-SQLite.md). Bốn bài test tự động Family vẫn qua.

## Nhìn sản phẩm như người chấm thi

Theo Điều 18, ba tiêu chí là sáng tạo, chất lượng và mức độ hoàn thiện, tiềm năng tác động. Đề bài yêu cầu sản phẩm trực tuyến, dùng được và AI tạo giá trị cốt lõi. Trong đề xuất của nhóm, Lan và Minh đã liên kết **trước** khi có sự cố. Điều kiện này ảnh hưởng trực tiếp đến cách trình diễn và cách đánh giá một người mới. [Thể lệ MoMo, Điều 18](https://techday.momo.vn/assets/docs/the-le-cuoc-thi.pdf#page=5) · [Đề thi chính thức](https://techday.momo.vn/topic.html) · [Đề xuất của nhóm, trang 4](Phut_Mot_AI_Product_Proposal_Updated.pdf#page=4)

| Thời điểm | Khó khăn của Lan | Hiện có gì để quan sát? | Khoảng trống đáng kiểm nhất |
|---|---|---|---|
| Tin vừa đến | Bị giục, sợ con gặp chuyện. Lan có thể trả lời ngay trong ứng dụng chat. | Có thể dùng màn mới ngay dưới vai khách, đọc được hành động chính trên điện thoại. | Lan vẫn phải rời chat và sao chép tin. Màn này chỉ nhận chữ. Hỏi người thử sẽ làm gì nếu chỉ nhận được ảnh chụp. |
| Trước khi chuyển tiền | Lan cần biết người gửi đang yêu cầu gì và vì sao phải chậm lại. | AI có thể biến “20 triệu” thành số tiền, trích đúng câu thúc ép, nêu điều còn thiếu và gợi ý kiểm tra độc lập. | Một lần chờ Gemini đã hết hạn. Đo cả thời gian chờ và khả năng Lan tìm được bước đi tiếp trong nhánh lỗi. |
| Cần hỏi Minh | Nhấn trả lời vào đúng đoạn chat đáng ngờ có thể đưa Lan quay về người đang giả danh. | **Hỏi người thân** mang đúng hồ sơ sang bước chọn tài khoản đã liên kết và chọn chi tiết. | Nếu hai người chưa liên kết, mã mời và hai xác nhận tạo thêm việc ngay lúc gấp. Demo chính dùng cặp đã liên kết. Test người mới phải ghi lại ma sát này riêng. |
| Sau khi Minh trả lời | Yêu cầu có thể đổi số tiền sau khi đã được đối chiếu. | Minh phủ nhận phiếu 20 triệu. Nếu Lan sửa thành 2 triệu, phiếu cũ giữ nguyên số tiền và phản hồi, có trạng thái hết hiệu lực do đổi bản. | Đây là bằng chứng sáng tạo cụ thể để giám khảo tự thử. Màn Minh còn các mã trạng thái kỹ thuật. [Kịch bản hai vai](05-Tu-test-Lan-va-Minh.md) |

**Kết luận ở mốc này.** Luồng đã xử lý được tình huống *từ tin đáng ngờ tới một câu hỏi cụ thể dành cho đúng người thân* ở local. Để chứng minh mức hoàn thiện, cần một URL để người ngoài tự dán tin mới, gặp kết quả hoặc lỗi, rồi đi tiếp. Để chứng minh tác động, cần quan sát người dùng thực sự chọn được kênh đối chiếu độc lập. Một màn đẹp, một HTTP 201 hay một câu trả lời do người làm dự án đọc thuộc đều chưa đo được việc đó.

**Phép thử trước khi nộp.** Mời ba người chưa xem demo, ưu tiên có người thường nhận tin nhắn từ con cháu. Dùng cùng một tin giả lập. Trước khi mở app hỏi “Nếu vừa nhận tin này, cô/chú sẽ làm gì tiếp theo?”. Cho họ dùng app mà không chỉ nút, rồi hỏi lại và nhờ họ chỉ đúng câu khiến họ muốn kiểm tra. Ghi từng người vào bốn cột *hành động trước → hành động sau → thời gian tìm được bước tiếp theo → chỗ cần trợ giúp*. Mục tiêu nội bộ đề xuất là ít nhất 2/3 người trong 60 giây tìm được một căn cứ trong tin và tự chọn gọi theo số đã lưu hoặc hỏi đúng tài khoản đã liên kết. Tính cả thời gian chờ AI. Nếu ứng dụng lỗi, ghi riêng họ có tự tìm được lối lưu nháp hay không. Đây là phép thử định hướng với mẫu nhỏ, chưa có số liệu người thật.
