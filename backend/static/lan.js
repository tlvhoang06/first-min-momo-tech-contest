// Lấy các phần tử một lần khi trình duyệt đã dựng xong màn kiểm tra.
const form = document.querySelector("#form");
const message = document.querySelector("#message"); // Tin Lan nhập hoặc dán.
const statusLine = document.querySelector("#status"); // Đọc cả bằng trình đọc màn hình.
const result = document.querySelector("#result"); // Chỉ hiện khi backend trả về một hồ sơ.
const analyze = document.querySelector("#analyze"); // Sau lỗi, nút chính cho phép thử lại.
let previousPayload, sendKey; // Giữ khóa lần gửi để tránh thêm hồ sơ trùng khi mạng lỗi.

function lockForm(locked) {
  message.readOnly = locked; // Tin trên màn hình luôn khớp với tin đang gửi.
  for (const button of form.querySelectorAll("button")) button.disabled = locked; // Chặn bấm hai lần.
}

function showFacts(details) {
  const facts = document.querySelector("#facts"); // Hiển thị chi tiết của phiên bản hiện hành.
  facts.replaceChildren(); // Xóa các hàng của lần đọc trước khi render lại.
  for (const input of editor.querySelectorAll("input")) { // Dùng cùng bảng trường với form sửa.
    const row = document.createElement("div"); // Mỗi dòng gồm tên trường và giá trị.
    const label = document.createElement("dt"); // Nhãn lấy từ đúng ô Lan có thể sửa.
    label.textContent = input.labels[0].textContent.trim();
    const value = document.createElement("dd"); // Trình đọc màn hình nhận diện đây là giá trị.
    const saved = details[input.name]; // Giá trị null nghĩa là hồ sơ thiếu thông tin này.
    value.textContent = input.name === "amount_vnd" && saved != null
      ? new Intl.NumberFormat("vi-VN").format(saved) + " đồng" : (saved ?? "Chưa rõ"); // Giữ số 0 đầu của tài khoản.
    row.append(label, value); // Ghép tên trường và giá trị vào một hàng.
    facts.append(row); // Thêm hàng vào danh sách người dùng nhìn thấy.
  }
}

function showEvidence(analysis) {
  const panel = document.querySelector("#reasoning"); // Phần giải thích chỉ dành cho lần đọc bằng AI.
  panel.hidden = !analysis; // Bản nháp không có kết luận của AI.
  if (!analysis) return; // Chỉ đọc trường evidence nếu có phân tích.
  document.querySelector("#signal").textContent = analysis.signal_status === "CONCERN"
    ? "Có dấu hiệu cần đối chiếu." : "Chưa thấy dấu hiệu rõ trong đoạn tin này. Danh tính người gửi vẫn cần được xác minh."; // Tín hiệu mô tả nội dung tin.
  const evidence = document.querySelector("#evidence"); // Nơi hiển thị câu trích trong tin gốc.
  evidence.replaceChildren(); // Bỏ các câu trích cũ khi Lan đổi hồ sơ.
  for (const item of analysis.evidence ?? []) { // Backend đã đối chiếu từng câu trích với nguồn.
    const quote = document.createElement("blockquote"); // Hiện lời trong tin tách khỏi diễn giải.
    quote.textContent = item.quote; // Dữ liệu người dùng được hiển thị như văn bản.
    const reason = document.createElement("p"); // Diễn giải đi kèm đúng câu trích.
    reason.textContent = item.reason; // Dùng lý do Gemini trả cho câu này.
    evidence.append(quote, reason); // Giữ câu trích và căn cứ cạnh nhau.
  }
  if (!evidence.childElementCount) evidence.textContent = "Chưa có trích đoạn làm căn cứ. Bạn vẫn có thể hỏi người thân qua kênh quen thuộc.";
  document.querySelector("#question").textContent = analysis.clarifying_question ?? ""; // Câu hỏi làm rõ nếu có.
}

function display(data, operation) {
  document.querySelector("#original").textContent = data.source_text; // Luôn giữ nguyên nguồn từ SQLite.
  document.querySelector("#result-title").textContent = data.analysis ? "Việc nên làm tiếp theo" : "Đã lưu bản nháp";
  document.querySelector("#action").textContent = data.analysis?.next_action ?? "Tin nhắn đã được lưu. Bạn có thể bổ sung chi tiết và hỏi người thân."; // Phân biệt gợi ý AI và lưu tay.
  showEvidence(data.analysis); // Gắn bằng chứng với lần phân tích ban đầu.
  showFacts(data.details); // Giá trị để đối chiếu lấy từ phiên bản mới nhất.
  document.querySelector("#operation").textContent = operation + " · " + data.case_id; // Mã HTTP và ID để học CRUD.
  document.querySelector("#output").textContent = JSON.stringify(data, null, 2); // JSON ở phần kỹ thuật.
  result.hidden = false; // Đưa kết quả đã sẵn sàng lên trang.
  showCaseEditor(data); // Nối nút Hỏi người thân, lịch sử và form PATCH với đúng hồ sơ.
}

async function openPage() {
  try {
    if (location.pathname.startsWith("/static/")) { // Lối vào trực tiếp trên server đã mở trước khi cập nhật.
      const home = await fetch("/", {cache: "no-store"}); // Route / cấp cookie chủ phiên cho khách mới.
      if (!home.ok) throw new Error("Chưa mở được phiên trên máy chủ."); // Chặn gửi khi chưa có phiên.
    }
    const caseId = new URLSearchParams(location.search).get("case"); // F5 hoặc quay lại từ Family mang theo mã này.
    if (caseId) {
      const response = await fetch("/api/cases/" + encodeURIComponent(caseId)); // GET đọc theo ID và cookie.
      const data = await response.json(); // Đọc JSON kể cả khi backend từ chối quyền xem.
      if (!response.ok) throw new Error(data.error.message); // Giữ thông báo từ server.
      display(data, "GET " + response.status); // Dựng lại nội dung đã lưu.
      document.querySelector("#result-title").focus(); // Khi mở lại từ Family, đưa Lan tới đúng hồ sơ.
    }
  } catch (error) {
    statusLine.textContent = error.message; // Cho người dùng biết lý do hồ sơ không mở được.
    statusLine.dataset.error = ""; // Tô nổi thông báo thay vì để trang trống.
  } finally {
    lockForm(false); // Cho phép tạo hồ sơ mới sau khi đọc xong.
  }
}

// Đăng ký callback bây giờ. Phần thân callback chỉ chạy khi người dùng gửi form.
form.addEventListener("submit", async event => {
  event.preventDefault(); // JavaScript gửi JSON, giữ nguyên nội dung trang.
  const route = event.submitter.value; // Nút chính gọi Gemini, nút lưu chỉ tạo bản nháp.
  if (!message.value.trim()) { // Tin chỉ chứa khoảng trắng cũng cần nhập lại.
    statusLine.textContent = "Bạn hãy nhập nội dung tin nhắn trước khi gửi."; // Chỉ cách sửa ngay tại ô nhập.
    message.focus(); // Đưa con trỏ về đúng vị trí cần sửa.
    return; // Chưa có nội dung, chưa gọi API.
  }
  const body = JSON.stringify({input_type: "text", text: message.value}); // API nhận văn bản gốc.
  if (previousPayload !== route + body) { // Ý định mới khi đổi nội dung hoặc nút bấm.
    previousPayload = route + body; // Lưu để nhận ra lần thử lại.
    sendKey = crypto.randomUUID(); // Backend dùng khóa này để tránh tạo trùng.
  }
  lockForm(true); // Khóa thao tác trong khi đợi kết quả.
  document.querySelector("#failure").hidden = true; // Gấp lại thông tin lỗi của lần gửi trước.
  delete statusLine.dataset.error; // Xóa kiểu lỗi của lần trước.
  statusLine.textContent = route.endsWith("/analyze") ? "Đang đọc tin nhắn… Nếu đang bị giục chuyển tiền, bạn có thể gọi qua số người thân đã lưu trong danh bạ." : "Đang lưu bản nháp…"; // Đưa ra một bước kiểm tra trong lúc đợi dịch vụ.
  result.hidden = true; // Tránh nhầm kết quả cũ với tin vừa gửi.
  try {
    const response = await fetch(route, {
      method: "POST", headers: {"Content-Type": "application/json", "Idempotency-Key": sendKey}, body
    }); // Flask nhận tin và chọn phân tích hoặc lưu tay theo route.
    const data = await response.json(); // Chỉ có hồ sơ khi backend lưu thành công.
    if (!response.ok) throw new Error(data.error.message); // Chuyển lỗi Gemini hoặc nhập liệu tới catch.
    history.replaceState(null, "", "?case=" + encodeURIComponent(data.case_id)); // F5 đọc lại cùng ID.
    display(data, "POST " + response.status); // Hiển thị đúng dữ liệu hồi đáp.
    statusLine.textContent = ""; // Kết quả bên dưới thay thế thông báo chờ.
    analyze.textContent = "Phân tích tin nhắn"; // Khôi phục nhãn sau lần thử lại thành công.
    document.querySelector("#result-title").focus(); // Người dùng bàn phím hoặc điện thoại đến ngay bước tiếp theo.
    previousPayload = undefined; // Một lần gửi mới sau thành công cần khóa mới.
  } catch (error) {
    statusLine.dataset.error = ""; // Phân biệt lỗi với thông báo đang xử lý.
    statusLine.textContent = route.endsWith("/analyze")
      ? "Chưa phân tích được. Tin vẫn còn ở đây. Bạn có thể thử lại hoặc lưu bản nháp để hỏi người thân."
      : "Chưa lưu được bản nháp. Tin vẫn còn ở đây để bạn thử lưu lại."; // Nêu bước có thể làm cho đúng thao tác.
    document.querySelector("#failure-message").textContent = error.message; // Người chạy demo có thể kiểm tra nguyên nhân cụ thể.
    document.querySelector("#failure").hidden = false; // Mở quyền xem chi tiết mà vẫn để hướng xử lý lên trước.
    if (route.endsWith("/analyze")) analyze.textContent = "Thử lại phân tích"; // Cùng route và nội dung dùng lại khóa cũ.
  } finally {
    lockForm(false); // Mở khóa cả hai lựa chọn khi đã nhận kết quả hoặc gặp lỗi.
  }
});
openPage(); // Chuẩn bị phiên rồi đọc lại hồ sơ nếu URL có mã.
