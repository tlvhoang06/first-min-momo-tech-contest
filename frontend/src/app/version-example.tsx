"use client";

import { useState } from "react";

export default function VersionExample() {
  // Chỉ chuyển ví dụ minh họa trên landing page. Mọi hồ sơ thật được tạo tại màn kiểm tra.
  const [edited, setEdited] = useState(false);
  return <div className="version-paper">
    <div className="version-switch" role="group" aria-label="Phiên bản minh họa">
      <button aria-pressed={!edited} onClick={() => setEdited(false)}>Yêu cầu ban đầu</button>
      <button aria-pressed={edited} onClick={() => setEdited(true)}>Sau khi Lan sửa</button>
    </div>
    <div aria-live="polite" aria-atomic="true"><div key={String(edited)} className="version-content">
      <small>{edited ? "Hồ sơ minh họa · bản 2" : "Hồ sơ minh họa · bản 1"}</small>
      <strong>{edited ? "2.000.000" : "20.000.000"} <span>đồng</span></strong>
      <p>{edited ? "Chưa có phản hồi cho 2 triệu. Minh đã phủ nhận yêu cầu 20 triệu ở bản trước." : "Minh đã trả lời “Tôi không yêu cầu việc này” cho yêu cầu 20 triệu."}</p>
    </div></div>
  </div>;
}
