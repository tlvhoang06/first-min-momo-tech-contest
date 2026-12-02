# Giao diện Phút Một khi người dùng vừa nhận một tin lạ

## Trang giới thiệu và màn thao tác trên Next.js

Trang chủ dựng điện thoại bằng CSS 3D, gồm mặt kính, các lớp cạnh kim loại và mặt lưng có cụm camera. Chữ dùng Be Vietnam Pro không chân, tự phục vụ từ ứng dụng. Mô hình và lời nhắn là minh họa do nhóm dựng. [Bố cục chữ tham khảo](https://www.apple.com/vn/airpods-pro/) · [Chuyển động 3D tham khảo](https://webflow.com/made-in-webflow/website/earbuddies-spline) · [Chữ hiện theo cuộn](https://tympanus.net/Development/ScrollBlurTypography/)

**Cách tự thử ở cổng 3000.** Mở đầu trang, cuộn chậm đến câu “đừng gọi lại”. Dừng giữa lúc chữ đang rõ dần, rồi cuộn ngược. Tiếp tục xuống tới lúc thấy cụm camera. Khi mặt kính quay lại, máy hiển thị phiếu Lan gửi Minh với số tiền 20.000.000 đồng và lời phủ nhận của Minh. Ra khỏi cảnh điện thoại, bấm “Sau khi Lan sửa” để xem vì sao phản hồi cũ vẫn thuộc về 20 triệu. Với chế độ giảm chuyển động hoặc cửa sổ thấp, lời kể xuất hiện tuần tự ở dạng tĩnh.

**Cách đọc code.** [PhoneJourney](../frontend/src/app/phone-journey.tsx) lấy vị trí cuộn trong cảnh, đổi thành một số từ 0 đến 1 và truyền góc xoay, độ rõ của chữ, màn hình hiện tại cho [CSS](../frontend/src/app/product.css). Dừng cuộn giữ nguyên tiến độ. Cuộn ngược khôi phục trạng thái trước. Luồng minh họa chạy tại trình duyệt. Chọn “Dùng tin mẫu” để chuyển qua màn Lan với nội dung điền sẵn.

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

<details>
<summary>Ảnh minh họa Lan và prompt tạo ảnh</summary>

Ảnh được tạo bằng ImageGen tích hợp, sau đó xuất WebP cho desktop và điện thoại. [Ảnh dùng trên trang chủ](../frontend/public/images/lan-doc-tin.webp)

Photorealistic natural documentary editorial photograph for a Vietnamese digital safety product. A Vietnamese mother in her late forties with simple dark shoulder-length hair and pale warm linen shirt in profile, pausing quietly to read her dark smartphone in a sunlit Vietnamese apartment with deep forest-green louvered shutters, golden late-afternoon stripes of light and rich warm wood. Unposed, composed and thoughtful, with realistic hands. Architectural medium wide shot, subject on the right half and phone near the center. Portrait/near square composition for a tall hero crop. Gentle analog film grain, deep natural tonal contrast, restrained saturation, premium independent editorial photography. The phone screen faces her, no legible text, no graphics, no typography, no logos.

</details>
