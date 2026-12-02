"use client";
import {useEffect,useState} from "react";

export default function Guide(){
  const [url,setUrl]=useState("");
  useEffect(()=>{const timer=setTimeout(()=>setUrl(location.origin),0);return ()=>clearTimeout(timer);},[]);
  return <main className="narrow judge-guide"><h1>Thử <em>Phút Một</em></h1>
    <p>Kiểm tra tin nhắn giục chuyển tiền và hỏi đúng người thân về chính yêu cầu đó.</p>
    {url&&<p><b>Địa chỉ sản phẩm</b><br/><a href={url}>{url}</a></p>}
    <h2>Lan nhận tin nhờ chuyển 20 triệu</h2>
    <ol><li>Mở trang sản phẩm, bấm <b>Kiểm tra tin nhắn</b>. Chọn <b>Dùng tin mẫu</b> hoặc dán một tin mới. Bấm <b>Phân tích tin nhắn</b> để xem bằng chứng, số tiền và việc nên làm. Cũng có thể dùng ảnh PNG/JPEG dưới 1,8 MB.</li>
    <li>Chọn <b>Hỏi người thân</b> rồi tạo mã mời. Trong một trình duyệt riêng tư khác, mở cùng địa chỉ, chọn <b>Người thân</b>, nhập mã và nhận lời mời. Trở lại cửa sổ Lan và xác nhận liên kết.</li>
    <li>Lan chọn hành động và số tiền muốn chia sẻ, đánh dấu người nhận là người trong tin rồi gửi phiếu. Minh mở hộp phiếu và chọn <b>Tôi không yêu cầu việc này</b>.</li>
    <li>Lan thấy lời phủ nhận. Mở lại hồ sơ, sửa số tiền thành 2 triệu và xem lại phiếu. Phản hồi cũ vẫn thuộc yêu cầu 20 triệu.</li></ol>
    <p>Mỗi trình duyệt được cấp phiên khách riêng. Luồng Lan–Minh không cần mật khẩu. Chỉ dùng tin giả lập khi diễn tập. Khi Gemini bận có thể lưu bản nháp và tiếp tục đối chiếu.</p>
    <button className="primary" onClick={()=>window.print()}>In hoặc lưu PDF A4</button></main>;
}
