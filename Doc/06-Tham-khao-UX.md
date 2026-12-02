# Giao diện Phút Một khi người dùng vừa nhận một tin lạ

## Trang giới thiệu và màn thao tác trên Next.js

Người lần đầu vào `/` thấy tình huống chuyển tiền, nút mở form, sơ đồ ba bước và ví dụ đổi số tiền. Người đã biết việc cần làm có thể mở thẳng `/kiem-tra`. Nhấn vào thẻ tin của Minh sẽ điền sẵn tin giả lập. Chỉ nút phân tích trong biểu mẫu mới gửi dữ liệu tới Gemini.

| Trang thật để xem | Một thao tác để học bố cục | Quyết định thiết kế của Phút Một |
|---|---|---|
| [Wise](https://wise.com/) | Từ phần giới thiệu tìm nút gửi tiền và công cụ nhập số tiền | Cho Lan vào màn kiểm tra bằng một lần bấm ở đầu trang |
| [Linear](https://linear.app/) | Xem phần minh họa bằng giao diện sản phẩm, rồi cuộn đến phần Intake | Cho khách đổi từ yêu cầu 20 triệu sang 2 triệu và đọc phản hồi gắn với từng bản |
| [Signal](https://signal.org/) | Cuộn từ phần giới thiệu xuống Why use Signal và Share Without Insecurity | Tách lời giới thiệu, sơ đồ hành trình và tình huống quyền chia sẻ bằng các dải nền riêng |

Mở trang bằng bàn phím và bấm **Cách hoạt động**. Sơ đồ đọc từ trái sang phải trên máy tính và từ trên xuống trên điện thoại. Kim đồng hồ xoay và thẻ tin hiện một lần khi vào trang. Người dùng bật giảm chuyển động vẫn thấy ngay mọi nội dung. [Luồng chạy và cách test](09-Ban-nop-Nextjs-Supabase.md)

## Tài liệu nguyên mẫu cổng 5051

Đã áp dụng thiết kế cho màn Lan trên Flask ở cổng 5051. Xem [màn đã làm, kết quả kiểm thử và các điểm còn vướng trong hành trình](07-Man-Lan-va-kiem-chung-san-pham.md). Màn hộp phiếu của Minh vẫn ở bước đề xuất.

Lan mở trang vì muốn biết nên làm gì với tin nhắn trước mặt. Minh mở trang vì Lan vừa hỏi một câu cụ thể. Hai người cần hai điểm bắt đầu khác nhau. Ba trang dưới đây được chọn theo mức phù hợp với hai việc đó.

| Trang tham khảo | Điều quan sát được trên trang thật | Áp dụng vào Phút Một |
|---|---|---|
| [Have I Been Pwned](https://haveibeenpwned.com/) | Ngay đầu trang là một câu mô tả việc kiểm tra, một ô email và một nút Check. Người dùng có thể bắt đầu ngay. | Chọn làm mẫu chính cho trang của Lan. Đổi tiêu đề “Hồ sơ tin nhắn” thành **Kiểm tra tin nhắn đáng ngờ**. Đặt ô dán tin bên dưới, dùng nút chính **Phân tích tin nhắn**. Giữ **Lưu bản nháp** làm hành động phụ. |
| [NHS 111 online](https://111.nhs.uk/) | Trang mở bằng điều dịch vụ có thể giúp người đọc làm tiếp, rồi đưa ra các lựa chọn theo nhu cầu với nhãn dễ hiểu. | Khi Minh mở hộp phiếu, đặt **Lan muốn hỏi bạn về yêu cầu chuyển 20 triệu đồng** lên trước danh sách liên kết. Cho Minh đọc phần được chia sẻ và chọn câu trả lời ngay bên dưới. Tên người, số tiền và hành động lấy từ phiếu thực tế, chỉ hiện chi tiết Lan đã chọn. |
| [Scamwatch](https://www.scamwatch.gov.au/) | Người đang tìm dấu hiệu lừa đảo và người đã gặp sự cố có lối vào riêng. Nhãn mô tả tình huống của họ bằng lời thông thường. | Sau khi Lan gửi phiếu, hiện **Đang chờ Minh trả lời**. Khi Minh phủ nhận, hiện **Minh cho biết mình không yêu cầu chuyển tiền**. Đặt thời điểm, số tiền đã hỏi và phiên bản ngay dưới câu trả lời. |

## Thứ tự sửa đáng làm trước buổi nộp

1. **Trang đầu của Lan.** Hiện tiêu đề, nhãn **Nội dung tin nhắn**, ô nhập và nút chính trong màn hình đầu trên điện thoại. Dùng một cột, nền sáng, một màu nhấn cho hành động chính. Để người dùng nhận ra mục đích qua chính form nhập. Bỏ qua phần ảnh minh họa AI, bộ đếm và thẻ quảng cáo tính năng.
2. **Sau khi phân tích.** Đặt lời khuyên cụ thể và các chi tiết trích được lên đầu. Hiện **Chưa rõ** cho giá trị thiếu. Đặt **Hỏi người thân** ngay sau kết quả. Mã HTTP, UUID và JSON có thể nằm trong phần mở rộng **Chi tiết kỹ thuật** phục vụ lúc học.
3. **Hộp phiếu của Minh.** Đưa phiếu cần trả lời lên trước phần mời thêm người. Dùng cả chữ và màu cho trạng thái. Với phiếu cũ, viết **Lan đã sửa hồ sơ. Phản hồi này thuộc bản trước.** Giữ số tiền cũ ngay cạnh lời trả lời.
4. **Khi Gemini bận.** Giữ nguyên tin đã nhập. Đặt **Thử lại** và **Lưu bản nháp** cạnh thông báo để Lan tiếp tục trong cùng màn hình.

## Tự đo xem giao diện đã dễ dùng chưa

Mở trang ở chiều rộng 390 px. Nhờ người chưa xem demo thực hiện hai việc mà không chỉ vị trí nút. Thứ nhất, dán một tin và tìm bước nên làm tiếp theo. Thứ hai, đóng vai Minh rồi đọc lại số tiền mình được hỏi và gửi lời phủ nhận. Ghi nhãn đầu tiên khiến họ dừng lại hoặc bấm nhầm. Chạy thêm một lượt bằng phím Tab và Enter để kiểm tra thứ tự ô nhập, nút gửi và phản hồi. Đây là tiêu chí cho lần sửa UI tiếp theo. [Kịch bản và dữ liệu thử](05-Tu-test-Lan-va-Minh.md)
