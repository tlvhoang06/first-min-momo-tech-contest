  // Form này nằm trong thẻ kết quả, tách khỏi form gửi tin cho Gemini.
  const editor = document.querySelector("#edit-case");
  const editStatus = document.querySelector("#edit-status"); // Báo lưu thành công hoặc lý do lỗi.
  let editingCase; // Giữ ID và phiên bản để gửi kèm khi lưu.

  function showCaseEditor(data) {
    editingCase = data; // Nhận dữ liệu do display chuyển tới sau khi server trả lời.
    document.querySelector("#share-family").href = "/family?case=" + encodeURIComponent(data.case_id); // Chủ hồ sơ chọn trường chia sẻ trên trang kế tiếp.
    document.querySelector("#version-heading").textContent = "Sửa chi tiết · phiên bản " + data.case_version; // Lan mở mục này khi muốn sửa bản đang xem.
    editStatus.textContent = ""; // Xóa trạng thái của lần sửa trước.
    const historyList = document.querySelector("#versions");
    historyList.replaceChildren(); // Dựng lịch sử từ các bản đã lưu trên server.
    for (const input of editor.querySelectorAll("input")) {
      input.value = data.details[input.name] ?? ""; // Trường chưa rõ hiện ô trống.
    }
    for (const snapshot of data.history) {
      const item = document.createElement("li"); // Mỗi phiên bản là một mục lịch sử.
      const title = document.createElement("strong");
      title.textContent = "Bản " + snapshot.version + (snapshot.version === 1 ? " · Ban đầu" : " · Người dùng sửa");
      item.append(title);
      const list = document.createElement("ul"); // Đối chiếu giá trị của từng trường.
      for (const input of editor.querySelectorAll("input")) {
        const field = document.createElement("li");
        const label = input.labels[0].textContent.trim(); // Dùng nhãn tiếng Việt ngay trên form.
        const mark = snapshot.changed_fields.includes(input.name) ? " (đã sửa)" : "";
        field.textContent = label + ": " + (snapshot.details[input.name] ?? "Chưa rõ") + mark;
        list.append(field); // textContent hiển thị an toàn cả dữ liệu người dùng nhập.
      }
      item.append(list);
      historyList.append(item);
    }
  }

  editor.addEventListener("submit", async event => {
    event.preventDefault(); // Giữ hồ sơ đang mở và gửi JSON thay cho chuyển trang.
    const changes = {}; // Chỉ gửi các trường có thay đổi.
    for (const input of editor.querySelectorAll("input")) {
      let value = input.value.trim() || null; // Xóa trắng biểu thị chi tiết chưa rõ.
      if (input.name === "amount_vnd" && value !== null) value = Number(value);
      if (value !== editingCase.details[input.name]) changes[input.name] = value;
    }
    if (!Object.keys(changes).length) {
      editStatus.textContent = "Các chi tiết vẫn giống bản đang mở.";
      return;
    }
    const fields = editor.querySelector("fieldset");
    fields.disabled = true; // Chờ server trước khi cho gửi tiếp.
    for (const button of form.querySelectorAll("button")) button.disabled = true; // Giữ nguyên hồ sơ đang sửa.
    try {
      const response = await fetch("/api/cases/" + encodeURIComponent(editingCase.case_id), {
        method: "PATCH", headers: {"Content-Type": "application/json"},
        body: JSON.stringify({expected_version: editingCase.case_version, changes})
      });
      const data = await response.json(); // Đọc bản mới hoặc thông báo xung đột.
      if (!response.ok) throw new Error(data.error.message);
      display(data, "PATCH " + response.status); // Cập nhật cả form lẫn lịch sử từ kết quả đã ghi.
      editStatus.textContent = "Đã lưu phiên bản " + data.case_version + ".";
    } catch (error) {
      editStatus.textContent = error.message; // Giữ nội dung đang nhập khi có lỗi.
    } finally {
      fields.disabled = false; // Cho người dùng sửa tiếp.
      for (const button of form.querySelectorAll("button")) button.disabled = false;
    }
  });
